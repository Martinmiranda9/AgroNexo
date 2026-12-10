'use server';

import { API_ORIGIN } from '@/core/config/api';
import { getBackendToken } from '@/core/auth/server';
import type { FarmMutationResult } from '@/core/models/farm-dashboard.model';
import {
  EXPECTED_DOCUMENT_DESCRIPTION_MAX,
  MONTHLY_CLOSE_STATUSES,
  TAX_DOCUMENT_TYPES,
  isTaxMonth,
  validateTaxDocumentInput,
  type MonthlyCloseStatus,
  type TaxDocumentInput,
  type TaxDocumentMonth,
  type TaxDocumentType,
} from '@/core/models/tax-document.model';
import { farmMutation, isGuid } from './farm-dashboard-request';

export type GetTaxDocumentMonthResult =
  | { status: 'ok'; month: TaxDocumentMonth }
  | { status: 'forbidden' | 'not-found' | 'unauthorized' | 'unavailable' | 'invalid' };

const basePath = (farmId: string, taxEntityId: string) =>
  `/api/v1/farms/${farmId}/tax-entities/${taxEntityId}`;

/** Los documentos de un CUIT en un mes (`AAAA-MM`; sin mes, el en curso), con lo esperado y lo que falta. */
export async function getTaxDocumentMonthAction(
  farmId: string,
  taxEntityId: string,
  month?: string
): Promise<GetTaxDocumentMonthResult> {
  if (!isGuid(farmId) || !isGuid(taxEntityId)) return { status: 'not-found' };
  if (month !== undefined && !isTaxMonth(month)) return { status: 'invalid' };

  const token = await getBackendToken();
  if (!token) return { status: 'unauthorized' };

  try {
    const query = month ? `?month=${encodeURIComponent(month)}` : '';
    const res = await fetch(`${API_ORIGIN}${basePath(farmId, taxEntityId)}/documents${query}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (res.ok) return { status: 'ok', month: (await res.json()) as TaxDocumentMonth };
    if (res.status === 400) return { status: 'invalid' };
    if (res.status === 401) return { status: 'unauthorized' };
    if (res.status === 403) return { status: 'forbidden' };
    if (res.status === 404) return { status: 'not-found' };
    return { status: 'unavailable' };
  } catch {
    return { status: 'unavailable' };
  }
}

/** El contador marca un documento como recibido sin archivo (le llegó por otro lado). */
export async function markTaxDocumentReceivedAction(
  farmId: string,
  taxEntityId: string,
  input: TaxDocumentInput
): Promise<FarmMutationResult<TaxDocumentMonth>> {
  if (!isGuid(farmId) || !isGuid(taxEntityId)) return { status: 'not-found' };
  const error = validateTaxDocumentInput(input);
  if (error) return { status: 'invalid', message: error };
  return farmMutation<TaxDocumentMonth>(
    `${basePath(farmId, taxEntityId)}/documents/received`,
    'POST',
    {
      month: input.month,
      type: input.type,
      description: input.description?.trim() || null,
      checklistItemId: isGuid(input.checklistItemId) ? input.checklistItemId : null,
      lotId: isGuid(input.lotId) ? input.lotId : null,
    }
  );
}

/** El contador marca un documento como revisado, o le saca la revisión. */
export async function reviewTaxDocumentAction(
  farmId: string,
  taxEntityId: string,
  documentId: string,
  reviewed: boolean
): Promise<FarmMutationResult<TaxDocumentMonth>> {
  if (!isGuid(farmId) || !isGuid(taxEntityId) || !isGuid(documentId))
    return { status: 'not-found' };
  return farmMutation<TaxDocumentMonth>(
    `${basePath(farmId, taxEntityId)}/documents/${documentId}/review`,
    'PATCH',
    { reviewed: reviewed === true }
  );
}

/** Borra un documento que no está revisado, con su archivo. */
export async function deleteTaxDocumentAction(
  farmId: string,
  taxEntityId: string,
  documentId: string
): Promise<FarmMutationResult<TaxDocumentMonth>> {
  if (!isGuid(farmId) || !isGuid(taxEntityId) || !isGuid(documentId))
    return { status: 'not-found' };
  return farmMutation<TaxDocumentMonth>(
    `${basePath(farmId, taxEntityId)}/documents/${documentId}`,
    'DELETE'
  );
}

function expectedBody(
  type: TaxDocumentType,
  description: string | null
): { body: object } | { message: string } {
  if (!TAX_DOCUMENT_TYPES.includes(type)) return { message: 'Elegí qué documento se espera.' };
  const text = description?.trim() ?? '';
  if (type === 'Other' && !text) return { message: 'Escribí qué documento se espera.' };
  if (text.length > EXPECTED_DOCUMENT_DESCRIPTION_MAX)
    return {
      message: `La descripción no puede superar los ${EXPECTED_DOCUMENT_DESCRIPTION_MAX} caracteres.`,
    };
  return { body: { type, description: text || null } };
}

/** Suma algo que se espera todos los meses, desde el mes en curso. */
export async function addExpectedDocumentAction(
  farmId: string,
  taxEntityId: string,
  type: TaxDocumentType,
  description: string | null
): Promise<FarmMutationResult<TaxDocumentMonth>> {
  if (!isGuid(farmId) || !isGuid(taxEntityId)) return { status: 'not-found' };
  const checked = expectedBody(type, description);
  if ('message' in checked) return { status: 'invalid', message: checked.message };
  return farmMutation<TaxDocumentMonth>(
    `${basePath(farmId, taxEntityId)}/expected-documents`,
    'POST',
    checked.body
  );
}

/** Deja de esperarlo desde el mes en curso; los meses anteriores no cambian. */
export async function removeExpectedDocumentAction(
  farmId: string,
  taxEntityId: string,
  itemId: string
): Promise<FarmMutationResult<TaxDocumentMonth>> {
  if (!isGuid(farmId) || !isGuid(taxEntityId) || !isGuid(itemId)) return { status: 'not-found' };
  return farmMutation<TaxDocumentMonth>(
    `${basePath(farmId, taxEntityId)}/expected-documents/${itemId}`,
    'DELETE'
  );
}

/** El contador pasa el mes a pendiente, en revisión o cerrado (o lo reabre). Solo se cierra un mes que ya terminó. */
export async function changeMonthlyCloseAction(
  farmId: string,
  taxEntityId: string,
  month: string,
  status: MonthlyCloseStatus
): Promise<FarmMutationResult<TaxDocumentMonth>> {
  if (!isGuid(farmId) || !isGuid(taxEntityId)) return { status: 'not-found' };
  if (!isTaxMonth(month)) return { status: 'invalid', message: 'El mes no es válido.' };
  if (!MONTHLY_CLOSE_STATUSES.includes(status))
    return { status: 'invalid', message: 'El estado del cierre no es válido.' };
  return farmMutation<TaxDocumentMonth>(
    `${basePath(farmId, taxEntityId)}/monthly-closes/${month}`,
    'PUT',
    { status }
  );
}

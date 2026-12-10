'use server';

import { API_ORIGIN } from '@/core/config/api';
import { getBackendToken } from '@/core/auth/server';
import type { FarmMutationResult } from '@/core/models/farm-dashboard.model';
import {
  TAX_DEADLINE_STATUSES,
  validateTaxDeadlineTemplate,
  type TaxDeadline,
  type TaxDeadlineStatus,
  type TaxDeadlineTemplate,
  type TaxDeadlineTemplateInput,
} from '@/core/models/tax-deadline.model';
import { farmMutation, isGuid } from './farm-dashboard-request';

export type GetTaxDeadlinesResult =
  | { status: 'ok'; deadlines: TaxDeadline[]; templates: TaxDeadlineTemplate[] }
  | { status: 'forbidden' | 'not-found' | 'unauthorized' | 'unavailable' };

const basePath = (farmId: string, taxEntityId: string) =>
  `/api/v1/farms/${farmId}/tax-entities/${taxEntityId}`;

/**
 * Los vencimientos de un CUIT del campo (de este mes a los próximos 90 días, más los pendientes ya vencidos) y las
 * plantillas que los generan.
 */
export async function getTaxDeadlinesAction(
  farmId: string,
  taxEntityId: string
): Promise<GetTaxDeadlinesResult> {
  if (!isGuid(farmId) || !isGuid(taxEntityId)) return { status: 'not-found' };

  const token = await getBackendToken();
  if (!token) return { status: 'unauthorized' };

  const get = (path: string) =>
    fetch(`${API_ORIGIN}${basePath(farmId, taxEntityId)}/${path}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });

  try {
    const [deadlinesRes, templatesRes] = await Promise.all([
      get('deadlines'),
      get('deadline-templates'),
    ]);
    for (const res of [deadlinesRes, templatesRes]) {
      if (res.status === 401) return { status: 'unauthorized' };
      if (res.status === 403) return { status: 'forbidden' };
      if (res.status === 404) return { status: 'not-found' };
      if (!res.ok) return { status: 'unavailable' };
    }
    return {
      status: 'ok',
      deadlines: (await deadlinesRes.json()) as TaxDeadline[],
      templates: (await templatesRes.json()) as TaxDeadlineTemplate[],
    };
  } catch {
    return { status: 'unavailable' };
  }
}

/** Lo que viaja al backend, revisado acá también: la pantalla no es la única que llama a la acción. */
function templateBody(input: TaxDeadlineTemplateInput): { body: object } | { message: string } {
  const error = validateTaxDeadlineTemplate(input);
  if (error) return { message: error };
  return {
    body: {
      kind: input.kind,
      title: input.kind === 'Other' ? input.title?.trim() : null,
      recurrence: input.recurrence,
      dayOfMonth: input.recurrence === 'Once' ? null : input.dayOfMonth,
      month: input.recurrence === 'Yearly' ? input.month : null,
      onceDate: input.recurrence === 'Once' ? input.onceDate : null,
      noticeDays: input.noticeDays,
    },
  };
}

/** El productor o el contador cargan un vencimiento que se repite; el backend genera los de los próximos 90 días. */
export async function createTaxDeadlineTemplateAction(
  farmId: string,
  taxEntityId: string,
  input: TaxDeadlineTemplateInput
): Promise<FarmMutationResult<TaxDeadlineTemplate>> {
  if (!isGuid(farmId) || !isGuid(taxEntityId)) return { status: 'not-found' };
  const checked = templateBody(input);
  if ('message' in checked) return { status: 'invalid', message: checked.message };
  return farmMutation<TaxDeadlineTemplate>(
    `${basePath(farmId, taxEntityId)}/deadline-templates`,
    'POST',
    checked.body
  );
}

/** Corrige un vencimiento: los pendientes de hoy en adelante se rehacen; lo presentado y lo pagado queda. */
export async function updateTaxDeadlineTemplateAction(
  farmId: string,
  taxEntityId: string,
  templateId: string,
  input: TaxDeadlineTemplateInput
): Promise<FarmMutationResult<TaxDeadlineTemplate>> {
  if (!isGuid(farmId) || !isGuid(taxEntityId) || !isGuid(templateId))
    return { status: 'not-found' };
  const checked = templateBody(input);
  if ('message' in checked) return { status: 'invalid', message: checked.message };
  return farmMutation<TaxDeadlineTemplate>(
    `${basePath(farmId, taxEntityId)}/deadline-templates/${templateId}`,
    'PUT',
    checked.body
  );
}

/** Borra un vencimiento que se repite y sus pendientes de hoy en adelante. */
export async function deleteTaxDeadlineTemplateAction(
  farmId: string,
  taxEntityId: string,
  templateId: string
): Promise<FarmMutationResult<void>> {
  if (!isGuid(farmId) || !isGuid(taxEntityId) || !isGuid(templateId))
    return { status: 'not-found' };
  return farmMutation<void>(
    `${basePath(farmId, taxEntityId)}/deadline-templates/${templateId}`,
    'DELETE'
  );
}

/** Marca un vencimiento como pendiente, presentado o pagado. */
export async function changeTaxDeadlineStatusAction(
  farmId: string,
  taxEntityId: string,
  deadlineId: string,
  status: TaxDeadlineStatus
): Promise<FarmMutationResult<TaxDeadline>> {
  if (!isGuid(farmId) || !isGuid(taxEntityId) || !isGuid(deadlineId))
    return { status: 'not-found' };
  if (!TAX_DEADLINE_STATUSES.includes(status))
    return { status: 'invalid', message: 'El estado del vencimiento no es válido.' };
  return farmMutation<TaxDeadline>(
    `${basePath(farmId, taxEntityId)}/deadlines/${deadlineId}/status`,
    'PATCH',
    { status }
  );
}

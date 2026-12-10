'use server';

import { API_ORIGIN } from '@/core/config/api';
import { getBackendToken } from '@/core/auth/server';
import type { FarmMutationResult } from '@/core/models/farm-dashboard.model';
import {
  LEGAL_NAME_MAX,
  TAX_ENTITY_TYPES,
  TAX_PROVINCE_MAX,
  VAT_CONDITIONS,
  isValidCuit,
  normalizeCuit,
  type FarmTaxEntity,
  type FarmTaxEntityInput,
} from '@/core/models/tax-entity.model';
import { farmMutation, isGuid, trimText } from './farm-dashboard-request';

export type GetFarmTaxEntitiesResult =
  | { status: 'ok'; taxEntities: FarmTaxEntity[] }
  /** Es del equipo pero no es el productor ni el contador: no ve los datos fiscales. */
  | { status: 'forbidden' }
  | { status: 'not-found' | 'unauthorized' | 'unavailable' };

const taxEntitiesPath = (farmId: string) => `/api/v1/farms/${farmId}/tax-entities`;

/** Los CUIT del campo: solo para el productor dueño y el contador del equipo. */
export async function getFarmTaxEntitiesAction(farmId: string): Promise<GetFarmTaxEntitiesResult> {
  if (!isGuid(farmId)) return { status: 'not-found' };

  const token = await getBackendToken();
  if (!token) return { status: 'unauthorized' };

  try {
    const res = await fetch(`${API_ORIGIN}${taxEntitiesPath(farmId)}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (res.ok) return { status: 'ok', taxEntities: (await res.json()) as FarmTaxEntity[] };
    if (res.status === 401) return { status: 'unauthorized' };
    if (res.status === 403) return { status: 'forbidden' };
    if (res.status === 404) return { status: 'not-found' };
    return { status: 'unavailable' };
  } catch {
    return { status: 'unavailable' };
  }
}

/** Lo que viaja al backend, revisado acá también: la pantalla no es la única que llama a la acción. */
function taxEntityBody(input: FarmTaxEntityInput): { body: object } | { message: string } {
  const cuit = normalizeCuit(trimText(input.cuit));
  if (!isValidCuit(cuit)) return { message: 'El CUIT no es válido. Revisá los 11 dígitos.' };

  const legalName = trimText(input.legalName);
  if (!legalName || legalName.length > LEGAL_NAME_MAX)
    return { message: 'Escribí la razón social.' };

  if (!TAX_ENTITY_TYPES.includes(input.type) || !VAT_CONDITIONS.includes(input.vatCondition))
    return { message: 'Elegí el tipo de persona y la condición frente al IVA.' };

  const province = trimText(input.province).slice(0, TAX_PROVINCE_MAX) || null;
  return {
    body: {
      cuit,
      legalName,
      type: input.type,
      vatCondition: input.vatCondition,
      province,
      hasMultilateralAgreement: input.hasMultilateralAgreement === true,
    },
  };
}

/** El productor o el contador suman el CUIT al campo (participación 100 %). */
export async function addFarmTaxEntityAction(
  farmId: string,
  input: FarmTaxEntityInput
): Promise<FarmMutationResult<FarmTaxEntity>> {
  if (!isGuid(farmId)) return { status: 'not-found' };
  const checked = taxEntityBody(input);
  if ('message' in checked) return { status: 'invalid', message: checked.message };
  return farmMutation<FarmTaxEntity>(taxEntitiesPath(farmId), 'POST', checked.body);
}

/** El productor o el contador corrigen los datos del CUIT; la participación queda como estaba. */
export async function updateFarmTaxEntityAction(
  farmId: string,
  taxEntityId: string,
  input: FarmTaxEntityInput
): Promise<FarmMutationResult<FarmTaxEntity>> {
  if (!isGuid(farmId) || !isGuid(taxEntityId)) return { status: 'not-found' };
  const checked = taxEntityBody(input);
  if ('message' in checked) return { status: 'invalid', message: checked.message };
  return farmMutation<FarmTaxEntity>(
    `${taxEntitiesPath(farmId)}/${taxEntityId}`,
    'PUT',
    checked.body
  );
}

/** Saca el CUIT del campo; sus datos quedan guardados para el productor. */
export async function removeFarmTaxEntityAction(
  farmId: string,
  taxEntityId: string
): Promise<FarmMutationResult<void>> {
  if (!isGuid(farmId) || !isGuid(taxEntityId)) return { status: 'not-found' };
  return farmMutation<void>(`${taxEntitiesPath(farmId)}/${taxEntityId}`, 'DELETE');
}

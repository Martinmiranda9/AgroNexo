'use server';

import { API_ORIGIN } from '@/core/config/api';
import { getBackendToken } from '@/core/auth/server';
import type { FarmMutationResult } from '@/core/models/farm-dashboard.model';
import {
  RENSPA_STATUSES,
  SISA_STATUSES,
  type TaxStatusRecord,
  type TaxStatusRecordInput,
  type TaxStatusSummary,
} from '@/core/models/tax-entity.model';
import { farmMutation, isGuid } from './farm-dashboard-request';

export type GetTaxStatusHistoryResult =
  | { status: 'ok'; history: TaxStatusRecord[] }
  | { status: 'forbidden' | 'not-found' | 'unauthorized' | 'unavailable' };

const statusPath = (farmId: string, taxEntityId: string) =>
  `/api/v1/farms/${farmId}/tax-entities/${taxEntityId}/status-records`;

/** Las consultas del estado fiscal de un CUIT del campo, la más reciente primero. */
export async function getTaxStatusHistoryAction(
  farmId: string,
  taxEntityId: string
): Promise<GetTaxStatusHistoryResult> {
  if (!isGuid(farmId) || !isGuid(taxEntityId)) return { status: 'not-found' };

  const token = await getBackendToken();
  if (!token) return { status: 'unauthorized' };

  try {
    const res = await fetch(`${API_ORIGIN}${statusPath(farmId, taxEntityId)}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (res.ok) return { status: 'ok', history: (await res.json()) as TaxStatusRecord[] };
    if (res.status === 401) return { status: 'unauthorized' };
    if (res.status === 403) return { status: 'forbidden' };
    if (res.status === 404) return { status: 'not-found' };
    return { status: 'unavailable' };
  } catch {
    return { status: 'unavailable' };
  }
}

/** El productor o el contador cargan una consulta del SISA, el RENSPA y el domicilio electrónico. */
export async function recordTaxStatusAction(
  farmId: string,
  taxEntityId: string,
  input: TaxStatusRecordInput
): Promise<FarmMutationResult<TaxStatusSummary>> {
  if (!isGuid(farmId) || !isGuid(taxEntityId)) return { status: 'not-found' };
  if (!SISA_STATUSES.includes(input.sisaStatus) || !RENSPA_STATUSES.includes(input.renspaStatus))
    return { status: 'invalid', message: 'Elegí el estado del SISA y del RENSPA.' };
  if (typeof input.checkedOn !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(input.checkedOn))
    return { status: 'invalid', message: 'Elegí la fecha de consulta.' };

  return farmMutation<TaxStatusSummary>(statusPath(farmId, taxEntityId), 'POST', {
    sisaStatus: input.sisaStatus,
    renspaStatus: input.renspaStatus,
    electronicAddressChecked: input.electronicAddressChecked === true,
    checkedOn: input.checkedOn,
  });
}

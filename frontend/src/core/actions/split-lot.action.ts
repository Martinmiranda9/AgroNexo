'use server';

import type { FarmMutationResult, Lot, LotInput } from '@/core/models/farm-dashboard.model';
import { farmMutation, isGuid } from './farm-dashboard-request';
import { lotBodies } from './lot-input';

/** Un lote se divide en dos lotes nuevos (igual que `SplitLotRequest`). */
const SPLIT_PARTS = 2;

/**
 * El productor dueño divide un lote en dos lotes nuevos. El original queda inactivo con su cultivo y sus actividades;
 * las partes arrancan sin cultivo.
 */
export async function splitLotAction(
  farmId: string,
  lotId: string,
  parts: LotInput[]
): Promise<FarmMutationResult<Lot[]>> {
  if (!isGuid(farmId) || !isGuid(lotId)) return { status: 'not-found' };
  if (!Array.isArray(parts) || parts.length !== SPLIT_PARTS)
    return { status: 'invalid', message: 'Un lote se divide en dos lotes nuevos.' };

  const result = lotBodies(parts);
  if (!result.ok) return { status: 'invalid', message: result.message };

  return farmMutation<Lot[]>(`/api/v1/farms/${farmId}/lots/${lotId}/splits`, 'POST', {
    parts: result.bodies,
  });
}

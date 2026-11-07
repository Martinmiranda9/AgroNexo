'use server';

import {
  LOT_NAME_MAX,
  type FarmMutationResult,
  type Lot,
  type MergeLotsInput,
} from '@/core/models/farm-dashboard.model';
import { farmMutation, isGuid, trimText } from './farm-dashboard-request';

/** Se unifican al menos 2 lotes (igual que `MergeLotsRequest`). */
const MIN_LOTS = 2;

/**
 * El productor dueño unifica dos o más lotes vecinos en uno nuevo con las hectáreas que declara. La forma la calcula
 * el backend; los originales quedan inactivos con su historial.
 */
export async function mergeLotsAction(
  farmId: string,
  input: MergeLotsInput
): Promise<FarmMutationResult<Lot>> {
  if (!isGuid(farmId)) return { status: 'not-found' };

  const lotIds = Array.isArray(input?.lotIds) ? [...new Set(input.lotIds)] : [];
  if (lotIds.length < MIN_LOTS || !lotIds.every(isGuid))
    return { status: 'invalid', message: 'Elegí al menos 2 lotes para unificar.' };

  const name = trimText(input?.name);
  if (!name || name.length > LOT_NAME_MAX) return { status: 'invalid', message: null };

  const hectares = Number(input?.hectares);
  if (!Number.isFinite(hectares) || hectares <= 0)
    return { status: 'invalid', message: 'Cargá las hectáreas del lote.' };

  return farmMutation<Lot>(`/api/v1/farms/${farmId}/lots/merges`, 'POST', {
    lotIds,
    name,
    hectares,
  });
}

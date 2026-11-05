'use server';

import {
  LOT_IMPORT_MAX,
  type FarmMutationResult,
  type Lot,
  type LotInput,
} from '@/core/models/farm-dashboard.model';
import { farmMutation, isGuid } from './farm-dashboard-request';
import { lotBodies } from './lot-input';

/**
 * El productor dueño o el agrónomo del equipo crean varios lotes de una vez (los polígonos de un KMZ/KML leído en el
 * navegador). El backend crea todos o ninguno.
 */
export async function importLotsAction(
  farmId: string,
  lots: LotInput[]
): Promise<FarmMutationResult<Lot[]>> {
  if (!isGuid(farmId)) return { status: 'not-found' };
  if (!Array.isArray(lots) || lots.length === 0 || lots.length > LOT_IMPORT_MAX)
    return {
      status: 'invalid',
      message: `Elegí entre 1 y ${LOT_IMPORT_MAX} lotes para importar.`,
    };

  const result = lotBodies(lots);
  if (!result.ok) return { status: 'invalid', message: result.message };

  return farmMutation<Lot[]>(`/api/v1/farms/${farmId}/lots/batch`, 'POST', {
    lots: result.bodies,
  });
}

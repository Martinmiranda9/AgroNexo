'use server';

import {
  LOT_TAG_NAME_MAX,
  type FarmMutationResult,
  type Lot,
  type LotTag,
} from '@/core/models/farm-dashboard.model';
import { farmMutation, isGuid, trimText } from './farm-dashboard-request';

const isValidName = (name: string) => name.length > 0 && name.length <= LOT_TAG_NAME_MAX;
const NAME_MESSAGE = 'Escribí el nombre de la etiqueta.';

/** El productor dueño crea una etiqueta de lotes del campo. */
export async function createLotTagAction(
  farmId: string,
  name: string
): Promise<FarmMutationResult<LotTag>> {
  if (!isGuid(farmId)) return { status: 'not-found' };
  const clean = trimText(name);
  if (!isValidName(clean)) return { status: 'invalid', message: NAME_MESSAGE };
  return farmMutation<LotTag>(`/api/v1/farms/${farmId}/lot-tags`, 'POST', { name: clean });
}

/** El productor dueño cambia el nombre de una etiqueta. */
export async function renameLotTagAction(
  farmId: string,
  tagId: string,
  name: string
): Promise<FarmMutationResult<LotTag>> {
  if (!isGuid(farmId) || !isGuid(tagId)) return { status: 'not-found' };
  const clean = trimText(name);
  if (!isValidName(clean)) return { status: 'invalid', message: NAME_MESSAGE };
  return farmMutation<LotTag>(`/api/v1/farms/${farmId}/lot-tags/${tagId}`, 'PUT', {
    name: clean,
  });
}

/** El productor dueño borra una etiqueta: sale de todos los lotes que la tenían. */
export async function deleteLotTagAction(
  farmId: string,
  tagId: string
): Promise<FarmMutationResult<void>> {
  if (!isGuid(farmId) || !isGuid(tagId)) return { status: 'not-found' };
  return farmMutation<void>(`/api/v1/farms/${farmId}/lot-tags/${tagId}`, 'DELETE');
}

/** El productor dueño o el agrónomo del equipo eligen las etiquetas de un lote (reemplazan a las que tenía). */
export async function setLotTagsAction(
  farmId: string,
  lotId: string,
  tagIds: string[]
): Promise<FarmMutationResult<Lot>> {
  if (!isGuid(farmId) || !isGuid(lotId)) return { status: 'not-found' };
  if (!Array.isArray(tagIds) || !tagIds.every(isGuid)) return { status: 'invalid', message: null };
  return farmMutation<Lot>(`/api/v1/farms/${farmId}/lots/${lotId}/tags`, 'PUT', {
    tagIds: [...new Set(tagIds)],
  });
}

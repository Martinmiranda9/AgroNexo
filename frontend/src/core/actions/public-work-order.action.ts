'use server';

import { API_ORIGIN } from '@/core/config/api';
import { ACTIVITY_NOTES_MAX, type FarmMutationResult } from '@/core/models/farm-dashboard.model';
import type {
  GetPublicWorkOrderResult,
  PublicWorkOrder,
  PublicWorkOrderProgressInput,
} from '@/core/models/work-order.model';
import { isPositiveNumber, problemDetail, trimText } from './farm-dashboard-request';

/** Los tokens que genera el backend son base64url de 32 bytes: lo demás no se manda. */
const isShareToken = (token: unknown): token is string =>
  typeof token === 'string' && /^[A-Za-z0-9_-]{20,100}$/.test(token);

const publicPath = (token: string) => `/api/v1/public/work-orders/${encodeURIComponent(token)}`;

/** La orden como la ve el contratista, sin sesión: el token del link es la única credencial. */
export async function getPublicWorkOrderAction(token: string): Promise<GetPublicWorkOrderResult> {
  if (!isShareToken(token)) return { status: 'not-found' };

  try {
    const res = await fetch(`${API_ORIGIN}${publicPath(token)}`, { cache: 'no-store' });
    if (res.ok) return { status: 'ok', order: (await res.json()) as PublicWorkOrder };
    if (res.status === 404) return { status: 'not-found' };
    return { status: 'unavailable' };
  } catch {
    return { status: 'unavailable' };
  }
}

/** "Empecé" o "Terminé" desde el link, con las hectáreas y, al terminar, la dosis aplicada. */
export async function reportPublicWorkOrderProgressAction(
  token: string,
  input: PublicWorkOrderProgressInput
): Promise<FarmMutationResult<PublicWorkOrder>> {
  if (!isShareToken(token)) return { status: 'not-found' };
  if (input?.status !== 'InProgress' && input?.status !== 'Completed')
    return { status: 'invalid', message: null };

  const note = trimText(input.note);
  const hectares = input.hectares;
  if (note.length > ACTIVITY_NOTES_MAX) return { status: 'invalid', message: null };
  if (hectares !== null && !isPositiveNumber(hectares)) return { status: 'invalid', message: null };

  try {
    const res = await fetch(`${API_ORIGIN}${publicPath(token)}/progress`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: input.status,
        hectares,
        executedOn: input.executedOn || null,
        note: note || null,
        appliedInputs: (input.appliedInputs ?? []).filter((i) => isPositiveNumber(i.appliedDose)),
      }),
      cache: 'no-store',
    });
    if (res.ok) return { status: 'ok', data: (await res.json()) as PublicWorkOrder };
    if (res.status === 400) return { status: 'invalid', message: await problemDetail(res) };
    if (res.status === 404) return { status: 'not-found' };
    return { status: 'unavailable' };
  } catch {
    return { status: 'unavailable' };
  }
}

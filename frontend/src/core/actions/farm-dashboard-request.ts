import { API_ORIGIN } from '@/core/config/api';
import { getBackendToken } from '@/core/auth/server';
import type { FarmMutationResult } from '@/core/models/farm-dashboard.model';

/** Detalle en español del ProblemDetails del backend, si vino. */
export async function problemDetail(res: Response): Promise<string | null> {
  try {
    const body = (await res.json()) as { detail?: unknown };
    return typeof body.detail === 'string' ? body.detail : null;
  } catch {
    return null;
  }
}

/**
 * Alta o cambio en el tablero del campo con el token del usuario. Traduce los códigos del backend a un resultado que la
 * pantalla sabe mostrar.
 */
export async function farmMutation<T>(
  path: string,
  method: 'POST' | 'PATCH' | 'PUT' | 'DELETE',
  body?: unknown
): Promise<FarmMutationResult<T>> {
  const token = await getBackendToken();
  if (!token) return { status: 'unauthorized' };

  try {
    const res = await fetch(`${API_ORIGIN}${path}`, {
      method,
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: 'no-store',
    });

    // 204 (una baja) no trae cuerpo.
    if (res.status === 204) return { status: 'ok', data: undefined as T };
    if (res.ok) return { status: 'ok', data: (await res.json()) as T };
    if (res.status === 400) return { status: 'invalid', message: await problemDetail(res) };
    if (res.status === 409) return { status: 'conflict', message: await problemDetail(res) };
    if (res.status === 401) return { status: 'unauthorized' };
    if (res.status === 403) return { status: 'forbidden' };
    if (res.status === 404) return { status: 'not-found' };
    return { status: 'unavailable' };
  } catch {
    return { status: 'unavailable' };
  }
}

/**
 * Lectura del campo con el token del usuario. No atrapa los errores de red: quien llama los traduce a `unavailable`
 * junto con el resto de su pedido.
 */
export async function farmQuery<T>(
  path: string,
  token: string
): Promise<{ status: 'ok'; data: T } | { status: 'not-found' | 'unauthorized' | 'unavailable' }> {
  const res = await fetch(`${API_ORIGIN}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  if (res.ok) return { status: 'ok', data: (await res.json()) as T };
  if (res.status === 401) return { status: 'unauthorized' };
  if (res.status === 404) return { status: 'not-found' };
  return { status: 'unavailable' };
}

/** El texto recortado; lo que no es texto cuenta como vacío. */
export const trimText = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

/** Un número finito mayor a cero (hectáreas, dosis). */
export const isPositiveNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0;

/** Ids de la ruta: el backend solo acepta GUIDs, así que se cortan antes de armar la URL. */
export const isGuid = (value: unknown): value is string =>
  typeof value === 'string' &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

import { LOT_NAME_MAX, type LotInput } from '@/core/models/farm-dashboard.model';
import type { GeoPoint } from '@/core/models/farm.model';
import { trimText } from './farm-dashboard-request';

/** Un lote dibujado necesita al menos 3 esquinas. */
const MIN_CORNERS = 3;

const isGeoPoint = (point: unknown): point is GeoPoint => {
  const p = point as GeoPoint | null;
  return (
    typeof p?.latitude === 'number' &&
    typeof p?.longitude === 'number' &&
    Math.abs(p.latitude) <= 90 &&
    Math.abs(p.longitude) <= 180
  );
};

interface LotRequestBody {
  name: string;
  hectares: number;
  boundaryCoordinates?: GeoPoint[];
}

export type LotBody = { ok: true; body: LotRequestBody } | { ok: false; message: string | null };

/**
 * Lo que se le manda al backend por cada lote de una importación o de una división: nombre, hectáreas declaradas y,
 * si se dibujó, la forma (solo referencia). Mismas reglas que el alta de un lote.
 */
export function lotBody(input: LotInput): LotBody {
  const name = trimText(input?.name);
  if (!name || name.length > LOT_NAME_MAX) return { ok: false, message: null };

  const hectares = Number(input?.hectares);
  if (!Number.isFinite(hectares) || hectares <= 0)
    return { ok: false, message: `Cargá las hectáreas de ${name}.` };

  const corners = input.boundaryCoordinates;
  if (corners === undefined || corners.length === 0) return { ok: true, body: { name, hectares } };

  if (!Array.isArray(corners) || corners.length < MIN_CORNERS || !corners.every(isGeoPoint))
    return { ok: false, message: `${name} necesita al menos 3 esquinas para ir dibujado.` };

  const boundaryCoordinates = corners.map(({ latitude, longitude }) => ({ latitude, longitude }));
  return { ok: true, body: { name, hectares, boundaryCoordinates } };
}

/** Los cuerpos de varios lotes, o el primer error. */
export function lotBodies(
  inputs: LotInput[]
): { ok: true; bodies: LotRequestBody[] } | { ok: false; message: string | null } {
  const bodies: LotRequestBody[] = [];
  for (const input of inputs) {
    const result = lotBody(input);
    if (!result.ok) return result;
    bodies.push(result.body);
  }
  return { ok: true, bodies };
}

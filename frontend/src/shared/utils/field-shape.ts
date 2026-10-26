/** Punto del perímetro en WGS84 (mismo formato que `GeoPoint` del modelo de campos). */
export interface ShapePoint {
  latitude: number;
  longitude: number;
}

const round = (value: number) => Math.round(value * 100) / 100;

/**
 * Pasa el perímetro de un campo a los `points` de un `<polygon>` que entra centrado en una caja de `width` × `height`,
 * con `padding` libre a cada lado. Corrige la longitud por la latitud para que la forma no se estire. Devuelve `null`
 * si no alcanza para dibujar un área (menos de tres esquinas o todas sobre una línea).
 */
export function fieldShapePoints(
  points: ShapePoint[],
  width: number,
  height: number,
  padding = 2
): string | null {
  const first = points[0];
  const last = points[points.length - 1];
  // El backend devuelve el anillo cerrado: el último punto repite el primero.
  const closed =
    points.length > 1 &&
    first !== undefined &&
    last !== undefined &&
    first.latitude === last.latitude &&
    first.longitude === last.longitude;
  const corners = closed ? points.slice(0, -1) : points;
  if (corners.length < 3) return null;

  const meanLatitude = corners.reduce((sum, p) => sum + p.latitude, 0) / corners.length;
  const xScale = Math.cos((meanLatitude * Math.PI) / 180);
  const projected = corners.map((p) => ({ x: p.longitude * xScale, y: -p.latitude }));

  const xs = projected.map((p) => p.x);
  const ys = projected.map((p) => p.y);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const spanX = Math.max(...xs) - minX;
  const spanY = Math.max(...ys) - minY;
  if (spanX === 0 || spanY === 0) return null;

  const scale = Math.min((width - padding * 2) / spanX, (height - padding * 2) / spanY);
  const offsetX = (width - spanX * scale) / 2;
  const offsetY = (height - spanY * scale) / 2;

  return projected
    .map((p) => `${round(offsetX + (p.x - minX) * scale)},${round(offsetY + (p.y - minY) * scale)}`)
    .join(' ');
}

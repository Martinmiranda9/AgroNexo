import { kml } from '@tmcw/togeojson';
import type { GeoPoint } from '@/core/models/farm.model';
import { areaHectares, hasCrossingEdges, openRing, roundHectares } from './lot-geometry';

/** Un polígono del archivo, listo para elegirlo y confirmar su nombre y sus hectáreas. */
export interface ImportedShape {
  /** Número del polígono en el archivo (1, 2, 3…): lo muestran el mapa y la lista. */
  number: number;
  /** El nombre que trae el archivo o "Lote N". */
  name: string;
  /** Esquinas sin el punto de cierre (solo el borde de afuera). */
  corners: GeoPoint[];
  /** Superficie del dibujo, con un decimal: se propone como hectáreas declaradas. */
  drawnHectares: number;
  /** El borde se cruza consigo mismo: el backend no lo acepta, así que no se puede importar. */
  crossed: boolean;
}

export type ReadLotsFileResult =
  | { status: 'ok'; shapes: ImportedShape[] }
  /** No es .kmz ni .kml. */
  | { status: 'unsupported' }
  /** Se leyó pero no tiene polígonos. */
  | { status: 'empty' }
  /** Está dañado o no es un KML válido. */
  | { status: 'unreadable' };

type Position = number[];

/** El borde de afuera de cada polígono (los huecos no se usan: el lote es una referencia visual). */
function outerRings(geometry: GeoJSON.Geometry | null): Position[][] {
  if (!geometry) return [];
  switch (geometry.type) {
    case 'Polygon':
      return geometry.coordinates[0] ? [geometry.coordinates[0]] : [];
    case 'MultiPolygon':
      return geometry.coordinates.flatMap((polygon) => (polygon[0] ? [polygon[0]] : []));
    case 'GeometryCollection':
      return geometry.geometries.flatMap(outerRings);
    default:
      return [];
  }
}

const toPoint = ([longitude, latitude]: Position): GeoPoint => ({
  latitude: latitude ?? NaN,
  longitude: longitude ?? NaN,
});

const isValidPoint = (p: GeoPoint) =>
  Number.isFinite(p.latitude) &&
  Number.isFinite(p.longitude) &&
  Math.abs(p.latitude) <= 90 &&
  Math.abs(p.longitude) <= 180;

/** Los polígonos de un KML (texto). Puntos y líneas del archivo no son lotes: se ignoran. */
export function shapesFromKml(text: string): ImportedShape[] | null {
  const document = new DOMParser().parseFromString(text, 'text/xml');
  if (document.getElementsByTagName('parsererror').length > 0) return null;

  const shapes: ImportedShape[] = [];
  for (const feature of kml(document).features) {
    const rings = outerRings(feature.geometry);
    const fileName =
      typeof feature.properties?.name === 'string' ? feature.properties.name.trim() : '';

    rings.forEach((ring, index) => {
      const corners = openRing(ring.map(toPoint));
      if (corners.length < 3 || !corners.every(isValidPoint)) return;

      const number = shapes.length + 1;
      // Un MultiPolygon con nombre: cada parte lleva el nombre y su número para que no se repitan.
      const name = fileName
        ? rings.length > 1
          ? `${fileName} ${index + 1}`
          : fileName
        : `Lote ${number}`;
      shapes.push({
        number,
        name,
        corners,
        drawnHectares: roundHectares(areaHectares(corners)),
        crossed: hasCrossingEdges(corners),
      });
    });
  }
  return shapes;
}

const extensionOf = (fileName: string) => fileName.toLowerCase().split('.').pop() ?? '';

/** Lee un .kmz (un zip con el KML adentro) o un .kml y devuelve sus polígonos. */
export async function readLotsFile(file: File): Promise<ReadLotsFileResult> {
  const extension = extensionOf(file.name);
  if (extension !== 'kmz' && extension !== 'kml') return { status: 'unsupported' };

  try {
    let text: string;
    if (extension === 'kml') {
      text = await file.text();
    } else {
      // jszip pesa: se baja recién cuando alguien sube un KMZ.
      const { default: JSZip } = await import('jszip');
      const zip = await JSZip.loadAsync(file);
      const entry =
        zip.file('doc.kml') ?? zip.file(/\.kml$/i).find((candidate) => !candidate.dir) ?? null;
      if (!entry) return { status: 'unreadable' };
      text = await entry.async('text');
    }

    const shapes = shapesFromKml(text);
    if (shapes === null) return { status: 'unreadable' };
    return shapes.length > 0 ? { status: 'ok', shapes } : { status: 'empty' };
  } catch {
    return { status: 'unreadable' };
  }
}

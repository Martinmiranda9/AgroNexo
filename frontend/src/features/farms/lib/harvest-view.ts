import type { LotCrop } from '@/core/models/farm-dashboard.model';
import type { HarvestAmountMode, HarvestEntry } from '@/core/models/harvest.model';
import { cropLabel, numberLabel } from './dashboard-view';
import { DEVIATION_THRESHOLD } from './work-order-view';

const WHOLE = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 });

/** 285000 → "285 t"; 812500 → "812,5 t". La pantalla muestra toneladas; el backend guarda kg. */
export const tonnesLabel = (kg: number): string => `${numberLabel(kg / 1000)} t`;

/** 3353 → "3.353 kg/ha". */
export const kgPerHaLabel = (kgPerHa: number): string => `${WHOLE.format(kgPerHa)} kg/ha`;

/** kg por hectárea sin decimales, como el backend; sin hectáreas, 0. */
export const kgPerHectare = (kg: number, hectares: number): number =>
  hectares > 0 ? Math.round(kg / hectares) : 0;

/** "Soja de primera", "Soja 2da": el nombre largo para títulos y el corto para la tabla. */
export const harvestCropLabel = (entry: Pick<HarvestEntry, 'crop' | 'sequence'>): string =>
  `${cropLabel(entry.crop)} de ${entry.sequence === 'Second' ? 'segunda' : 'primera'}`;

/** De dónde sale el dato de la fila. */
export function harvestSourceLabel(entry: Pick<HarvestEntry, 'source' | 'orderCount'>): string {
  if (entry.source === 'Manual') return 'Cargado a mano';
  if (entry.source === 'None') return 'Sin cosechar';
  return entry.orderCount === 1 ? '1 orden' : `${entry.orderCount} órdenes`;
}

/**
 * Cómo se marca el rinde contra el esperado: naranja si queda más de un 10 % abajo (el mismo umbral que recomendado
 * contra ejecutado), verde si llega o pasa, gris si queda apenas abajo.
 */
export function yieldDeviationTone(deviation: number): 'warning' | 'success' | 'secondary' {
  if (deviation < -DEVIATION_THRESHOLD) return 'warning';
  if (deviation >= 0) return 'success';
  return 'secondary';
}

/** kg totales de lo que se escribió: toneladas por 1.000 o kg/ha por las hectáreas. */
export function harvestKg(mode: HarvestAmountMode, amount: number, hectares: number): number {
  if (!(amount > 0)) return 0;
  return mode === 'tonnes' ? amount * 1000 : amount * (hectares > 0 ? hectares : 0);
}

/** Al cambiar de toneladas a kg/ha (o al revés), el mismo dato en la otra unidad. */
export function convertHarvestAmount(
  from: HarvestAmountMode,
  amount: number,
  hectares: number
): number {
  if (!(amount > 0) || !(hectares > 0)) return NaN;
  const kg = harvestKg(from, amount, hectares);
  return from === 'tonnes' ? kgPerHectare(kg, hectares) : Math.round(kg / 100) / 10;
}

/** Diferencia contra el esperado mientras se escribe; `null` sin alguno de los dos. */
export function previewDeviation(kgPerHa: number, expected: number | null): number | null {
  if (!expected || !(expected > 0) || !(kgPerHa > 0)) return null;
  return (kgPerHa - expected) / expected;
}

const dayNumber = (iso: string) => {
  const [year, month, day] = iso.split('-').map(Number);
  return Date.UTC(year, month - 1, day) / 86_400_000;
};

/**
 * El cultivo que cosecha una orden, como lo elige el backend: el único o, con doble cultivo, el de cosecha prevista más
 * cerca de la fecha (a igual distancia, o sin fechas, el de primera). `null` si el lote no tiene cultivo.
 */
export function defaultHarvestCrop<T extends Pick<LotCrop, 'sequence' | 'expectedHarvestDate'>>(
  crops: T[],
  date: string
): T | null {
  const ordered = [...crops].sort((a, b) =>
    a.sequence === b.sequence ? 0 : a.sequence === 'First' ? -1 : 1
  );
  let best: T | null = null;
  let bestDistance = Infinity;
  for (const crop of ordered) {
    const distance =
      crop.expectedHarvestDate && date
        ? Math.abs(dayNumber(crop.expectedHarvestDate) - dayNumber(date))
        : Number.MAX_SAFE_INTEGER;
    if (best === null || distance < bestDistance) {
      best = crop;
      bestDistance = distance;
    }
  }
  return best;
}

/** Hay cosecha cargada (de órdenes o a mano). */
export const isHarvested = (entry: Pick<HarvestEntry, 'totalYieldKg'>): boolean =>
  entry.totalYieldKg !== null;

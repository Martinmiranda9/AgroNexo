import type { TaxDeadline, TaxDeadlineGroup } from '@/core/models/tax-deadline.model';
import type {
  FarmTaxEntity,
  TaxStatusRecord,
  TaxTrafficLight,
} from '@/core/models/tax-entity.model';
import { professionalRoleLabel } from '@/shared/constants/roles';

/** El semáforo en pill clara: verde, naranja o rojo, como todos los estados de la app. */
export const TAX_LIGHT_BADGE: Record<TaxTrafficLight, 'success' | 'warning' | 'destructive'> = {
  Green: 'success',
  Orange: 'warning',
  Red: 'destructive',
};

/** `2026-11-03` → `3/11/2026`. */
export function formatCheckedOn(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  return `${day}/${month}/${year}`;
}

/** Días entre dos fechas `AAAA-MM-DD` (positivo si `from` es anterior). */
export function daysBetween(from: string, to: string): number {
  const ms = Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`);
  return Math.round(ms / 86_400_000);
}

/** "hoy", "ayer" o "hace 6 días". */
export function daysAgoLabel(days: number): string {
  if (days <= 0) return 'hoy';
  if (days === 1) return 'ayer';
  return `hace ${days} días`;
}

/** "3/11/2026 · hace 6 días". */
export const checkedOnLabel = (isoDate: string, days: number): string =>
  `${formatCheckedOn(isoDate)} · ${daysAgoLabel(days)}`;

/** "Luis Gómez (contador)"; el productor va con su nombre solo. */
export function recordedByLabel(recordedBy: TaxStatusRecord['recordedBy']): string {
  return recordedBy.role
    ? `${recordedBy.name} (${professionalRoleLabel(recordedBy.role).toLowerCase()})`
    : recordedBy.name;
}

const LIGHT_RANK: Record<TaxTrafficLight, number> = { Green: 0, Orange: 1, Red: 2 };

/** El CUIT en peor estado fiscal (para el aviso del Resumen); `null` si no hay ninguno o todos están en verde. */
export function worstTaxEntity(taxEntities: FarmTaxEntity[]): FarmTaxEntity | null {
  const worst = taxEntities.reduce<FarmTaxEntity | null>(
    (current, t) =>
      !current || LIGHT_RANK[t.status.light] > LIGHT_RANK[current.status.light] ? t : current,
    null
  );
  return worst && worst.status.light !== 'Green' ? worst : null;
}

/** Estado de un vencimiento en pill clara: rojo vencido, naranja por vencer, gris pendiente, verde hecho. */
export const TAX_DEADLINE_BADGE: Record<
  TaxDeadlineGroup,
  'destructive' | 'warning' | 'secondary' | 'success'
> = {
  overdue: 'destructive',
  dueSoon: 'warning',
  upcoming: 'secondary',
  done: 'success',
};

/** "Vencido", "Por vencer", "Pendiente", "Presentado" o "Pagado". */
export function taxDeadlinePillLabel(d: TaxDeadline): string {
  if (d.status === 'Paid') return 'Pagado';
  if (d.status === 'Filed') return 'Presentado';
  if (d.isOverdue) return 'Vencido';
  if (d.isDueSoon) return 'Por vencer';
  return 'Pendiente';
}

/** `2026-11-18` → `18/11`. */
export function taxDeadlineShortDate(isoDate: string): string {
  const [, month, day] = isoDate.split('-').map(Number);
  return `${day}/${month}`;
}

const WEEKDAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

/** `2026-11-18` → `miércoles`. */
export const taxDeadlineWeekday = (isoDate: string): string =>
  WEEKDAYS[new Date(`${isoDate}T00:00:00Z`).getUTCDay()];

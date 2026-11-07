import type { CampaignPlanEntry, CampaignPlanLot } from '@/core/models/campaign-plan.model';
import type { FarmActivity, FarmActivityType, IsoDate } from '@/core/models/farm-dashboard.model';
import type { FarmMember, Workspace } from '@/core/models/farm.model';
import type {
  FarmInputType,
  InputDoseUnit,
  InputTotalUnit,
  WorkOrderInputDraft,
} from '@/core/models/work-order.model';
import { professionalRoleLabel } from '@/shared/constants/roles';
import { cropLabel, numberLabel } from './dashboard-view';

export const INPUT_TYPE_LABEL: Record<FarmInputType, string> = {
  Herbicide: 'Herbicida',
  Insecticide: 'Insecticida',
  Fungicide: 'Fungicida',
  Fertilizer: 'Fertilizante',
  Seed: 'Semilla',
  Adjuvant: 'Coadyuvante',
};

export const INPUT_TYPE_OPTIONS: FarmInputType[] = [
  'Herbicide',
  'Insecticide',
  'Fungicide',
  'Fertilizer',
  'Seed',
  'Adjuvant',
];

export const DOSE_UNIT_LABEL: Record<InputDoseUnit, string> = {
  LitersPerHectare: 'l/ha',
  KilogramsPerHectare: 'kg/ha',
  CubicCentimetersPerHectare: 'cc/ha',
  SeedsPerSquareMeter: 'sem/m²',
};

export const DOSE_UNIT_OPTIONS: InputDoseUnit[] = [
  'LitersPerHectare',
  'KilogramsPerHectare',
  'CubicCentimetersPerHectare',
  'SeedsPerSquareMeter',
];

export const TOTAL_UNIT_LABEL: Record<InputTotalUnit, string> = {
  Liters: 'l',
  Kilograms: 'kg',
  Seeds: 'semillas',
};

/** Labores que se mandan como orden, en el orden de la maqueta. */
export const ORDER_TYPE_OPTIONS: FarmActivityType[] = [
  'Sowing',
  'Spraying',
  'Fertilization',
  'Tillage',
  'Harvest',
  'Other',
];

/** Mismo cálculo que el backend (`FarmActivityInput.Total`): la dosis por las hectáreas. */
export function inputTotal(
  dose: number,
  unit: InputDoseUnit,
  hectares: number
): { amount: number; unit: InputTotalUnit } {
  switch (unit) {
    case 'LitersPerHectare':
      return { amount: Math.round(dose * hectares * 100) / 100, unit: 'Liters' };
    case 'KilogramsPerHectare':
      return { amount: Math.round(dose * hectares * 100) / 100, unit: 'Kilograms' };
    case 'CubicCentimetersPerHectare':
      return { amount: Math.round((dose * hectares) / 10) / 100, unit: 'Liters' };
    default:
      return { amount: Math.round(dose * hectares * 10_000), unit: 'Seeds' };
  }
}

const MILLIONS = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 1 });

/** "240 l", "7.200 kg", "25,5 M semillas". */
export function totalLabel(amount: number, unit: InputTotalUnit): string {
  if (unit === 'Seeds' && amount >= 1_000_000)
    return `${MILLIONS.format(amount / 1_000_000)} M semillas`;
  return `${numberLabel(amount)} ${TOTAL_UNIT_LABEL[unit]}`;
}

/** "2 l/ha". */
export const doseLabel = (dose: number, unit: InputDoseUnit): string =>
  `${numberLabel(dose)} ${DOSE_UNIT_LABEL[unit]}`;

/** Lo aplicado contra lo recomendado: −0,1 → "−10 %". */
export function deviationLabel(deviation: number): string {
  const percent = Math.round(deviation * 100);
  return `${percent > 0 ? '+' : percent < 0 ? '−' : ''}${Math.abs(percent)} %`;
}

/** Se resalta cuando difiere un 10 % o más, como en el backend. */
export const DEVIATION_THRESHOLD = 0.1;

/** Diferencia de una dosis cargada contra la recomendada, para avisar mientras se escribe. */
export function doseDeviation(recommended: number, applied: number): number | null {
  if (!(recommended > 0) || !Number.isFinite(applied) || !(applied > 0)) return null;
  return Math.round(((applied - recommended) / recommended) * 10_000) / 10_000;
}

/** Fecha de la agenda: la planificada (o el vencimiento de la tarea) o, sin ella, la de la actividad. */
export const agendaDate = (activity: FarmActivity): IsoDate =>
  activity.plannedDate ?? activity.date;

/** Quien mira crea órdenes agronómicas: el productor dueño o el ingeniero agrónomo del equipo. */
export function canCreateWorkOrders(workspace: Workspace): boolean {
  if (workspace.viewerRole === 'Owner') return true;
  return myMember(workspace)?.role === 'Agronomist';
}

/** La participación de quien mira, si es un profesional del equipo. */
export const myMember = (workspace: Workspace): FarmMember | null =>
  workspace.members.find((member) => member.id === workspace.myMemberId) ?? null;

export const memberName = (member: FarmMember): string =>
  `${member.firstName} ${member.lastName}`.trim();

/** "Ana Pérez · Ing. agrónoma". */
export const memberOptionLabel = (member: FarmMember): string =>
  `${memberName(member)} · ${professionalRoleLabel(member.role)}`;

/** Responsable de la fila: el nombre y, debajo, su rol o "De afuera del equipo". */
export function assigneeLines(activity: FarmActivity): { name: string; detail: string } | null {
  const { assignee } = activity;
  if (!assignee) return null;
  return {
    name: assignee.name,
    detail: assignee.isExternal
      ? 'De afuera del equipo'
      : assignee.role
        ? professionalRoleLabel(assignee.role)
        : '',
  };
}

/** "2 · 300 l": cuántos insumos y, si todos van en la misma unidad, el total. */
export function inputsSummary(activity: FarmActivity): string {
  const { inputs } = activity;
  if (inputs.length === 0) return '—';
  const units = new Set(inputs.map((i) => i.totalUnit));
  const totals = inputs.map((i) => i.totalAmount);
  if (units.size !== 1 || totals.some((t) => t === null)) return String(inputs.length);
  const sum = totals.reduce<number>((acc, t) => acc + (t ?? 0), 0);
  return `${inputs.length} · ${totalLabel(sum, inputs[0].totalUnit)}`;
}

/** Orden de la lista: lo abierto primero, de lo más cercano a lo más lejano; después lo finalizado, lo último arriba. */
export function sortForList(activities: FarmActivity[]): FarmActivity[] {
  const open = activities
    .filter((a) => a.status !== 'Completed')
    .sort(
      (a, b) => agendaDate(a).localeCompare(agendaDate(b)) || a.createdAt.localeCompare(b.createdAt)
    );
  const done = activities
    .filter((a) => a.status === 'Completed')
    .sort(
      (a, b) => agendaDate(b).localeCompare(agendaDate(a)) || b.createdAt.localeCompare(a.createdAt)
    );
  return [...open, ...done];
}

/** Lunes de la semana de una fecha, como `2026-11-09`. */
export function weekStart(iso: IsoDate): IsoDate {
  const date = new Date(`${iso}T12:00:00Z`);
  const offset = (date.getUTCDay() + 6) % 7;
  date.setUTCDate(date.getUTCDate() - offset);
  return date.toISOString().slice(0, 10);
}

export function addDays(iso: IsoDate, days: number): IsoDate {
  const date = new Date(`${iso}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** Primer día del mes de una fecha. */
export const monthStart = (iso: IsoDate): IsoDate => `${iso.slice(0, 7)}-01`;

export function addMonths(iso: IsoDate, months: number): IsoDate {
  const date = new Date(`${monthStart(iso)}T12:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + months);
  return date.toISOString().slice(0, 10);
}

const WEEKDAY = new Intl.DateTimeFormat('es-AR', { weekday: 'short', timeZone: 'UTC' });
const MONTH = new Intl.DateTimeFormat('es-AR', { month: 'long', timeZone: 'UTC' });

/** "Lun". */
export const weekdayLabel = (iso: IsoDate): string => {
  const label = WEEKDAY.format(new Date(`${iso}T12:00:00Z`)).replace('.', '');
  return label.charAt(0).toUpperCase() + label.slice(1);
};

/** "9 al 15 de noviembre" o "28 de octubre al 3 de noviembre". */
export function weekRangeLabel(start: IsoDate): string {
  const end = addDays(start, 6);
  const day = (iso: IsoDate) => Number(iso.slice(8, 10));
  const month = (iso: IsoDate) => MONTH.format(new Date(`${iso}T12:00:00Z`));
  return month(start) === month(end)
    ? `${day(start)} al ${day(end)} de ${month(end)}`
    : `${day(start)} de ${month(start)} al ${day(end)} de ${month(end)}`;
}

/** "Noviembre 2026". */
export function monthLabel(iso: IsoDate): string {
  const name = MONTH.format(new Date(`${iso}T12:00:00Z`));
  return `${name.charAt(0).toUpperCase()}${name.slice(1)} ${iso.slice(0, 4)}`;
}

/** Densidad del plan como insumo de semilla: semillas/m² y kg/ha pasan igual; plantas/ha se pasa a semillas/m². */
function seedFromPlan(entry: CampaignPlanEntry): WorkOrderInputDraft | null {
  if (entry.seedingRate === null || entry.seedingRateUnit === null) return null;
  const productName = [cropLabel(entry.crop), entry.variety].filter(Boolean).join(' ');
  switch (entry.seedingRateUnit) {
    case 'SeedsPerSquareMeter':
      return {
        productName,
        type: 'Seed',
        dose: entry.seedingRate,
        doseUnit: 'SeedsPerSquareMeter',
      };
    case 'KilogramsPerHectare':
      return {
        productName,
        type: 'Seed',
        dose: entry.seedingRate,
        doseUnit: 'KilogramsPerHectare',
      };
    default:
      return {
        productName,
        type: 'Seed',
        dose: Math.round((entry.seedingRate / 10_000) * 100) / 100,
        doseUnit: 'SeedsPerSquareMeter',
      };
  }
}

/** Lo que trae una orden creada desde el plan (M3.6): prellenado, nada más. */
export interface WorkOrderPrefill {
  type: FarmActivityType;
  title: string;
  lotId: string;
  plannedDate: IsoDate | null;
  inputs: WorkOrderInputDraft[];
}

/** Orden de siembra con el cultivo, la variedad, la densidad y la fecha del plan del lote. */
export function sowingOrderFromPlan(
  lot: CampaignPlanLot,
  entry: CampaignPlanEntry
): WorkOrderPrefill {
  const seed = seedFromPlan(entry);
  return {
    type: 'Sowing',
    title: ['Siembra', cropLabel(entry.crop).toLowerCase(), entry.variety]
      .filter(Boolean)
      .join(' '),
    lotId: lot.lotId,
    plannedDate: entry.plannedSowingDate,
    inputs: seed ? [seed] : [],
  };
}

/** Mensaje de WhatsApp para el contratista: el resumen de la orden y el link de solo lectura. */
export function whatsappMessage(activity: FarmActivity, farmName: string, url: string): string {
  const lines = [
    `Orden de ${farmName}: ${activity.title}`,
    activity.lot ? `Lote: ${activity.lot.name} (${numberLabel(activity.lot.hectares)} ha)` : null,
    activity.plannedDate ? `Para el ${activity.plannedDate.split('-').reverse().join('/')}` : null,
    ...activity.inputs.map(
      (i) =>
        `• ${i.productName}: ${doseLabel(i.dose, i.doseUnit)}${
          i.totalAmount !== null ? ` (${totalLabel(i.totalAmount, i.totalUnit)})` : ''
        }`
    ),
    `Ver la orden y avisar cuando termines: ${url}`,
  ];
  return lines.filter(Boolean).join('\n');
}

export const whatsappUrl = (text: string): string =>
  `https://wa.me/?text=${encodeURIComponent(text)}`;

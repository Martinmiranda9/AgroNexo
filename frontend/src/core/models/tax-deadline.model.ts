/** Qué vence para un CUIT (`TaxDeadlineKind` del backend). */
export type TaxDeadlineKind =
  | 'Vat'
  | 'IncomeTax'
  | 'PersonalAssets'
  | 'GrossIncome'
  | 'Form931'
  | 'SisaProductiveInfo'
  | 'Other';

/** Cada cuánto se repite (`TaxDeadlineRecurrence` del backend). */
export type TaxDeadlineRecurrence = 'Monthly' | 'Yearly' | 'Once';

/** Estado de un vencimiento (`TaxDeadlineStatus` del backend). */
export type TaxDeadlineStatus = 'Pending' | 'Filed' | 'Paid';

/** Plantilla de un vencimiento que se repite (`TaxDeadlineTemplateResponse`). */
export interface TaxDeadlineTemplate {
  id: string;
  kind: TaxDeadlineKind;
  title: string | null;
  recurrence: TaxDeadlineRecurrence;
  dayOfMonth: number | null;
  month: number | null;
  /** `AAAA-MM-DD`, para los de una sola vez. */
  onceDate: string | null;
  noticeDays: number;
}

/** Un vencimiento concreto del CUIT (`TaxDeadlineResponse`). */
export interface TaxDeadline {
  id: string;
  templateId: string;
  taxEntityId: string;
  kind: TaxDeadlineKind;
  title: string | null;
  /** `AAAA-MM-DD`. */
  dueOn: string;
  status: TaxDeadlineStatus;
  /** Días que faltan; negativo si ya pasó. */
  daysUntilDue: number;
  isOverdue: boolean;
  isDueSoon: boolean;
}

/** Lo que se carga en el panel de un vencimiento (`TaxDeadlineTemplateRequest`). */
export interface TaxDeadlineTemplateInput {
  kind: TaxDeadlineKind;
  title: string | null;
  recurrence: TaxDeadlineRecurrence;
  dayOfMonth: number | null;
  month: number | null;
  onceDate: string | null;
  noticeDays: number;
}

export const TAX_DEADLINE_TITLE_MAX = 100;
export const TAX_DEADLINE_MAX_NOTICE_DAYS = 60;
export const TAX_DEADLINE_DEFAULT_NOTICE_DAYS = 7;

export const TAX_DEADLINE_KIND_LABEL: Record<TaxDeadlineKind, string> = {
  Vat: 'IVA',
  IncomeTax: 'Ganancias',
  PersonalAssets: 'Bienes Personales',
  GrossIncome: 'Ingresos Brutos',
  Form931: 'F.931 (cargas sociales)',
  SisaProductiveInfo: 'Información productiva SISA',
  Other: 'Otro',
};
export const TAX_DEADLINE_KINDS = Object.keys(TAX_DEADLINE_KIND_LABEL) as TaxDeadlineKind[];

export const TAX_DEADLINE_RECURRENCE_LABEL: Record<TaxDeadlineRecurrence, string> = {
  Monthly: 'Todos los meses',
  Yearly: 'Una vez por año',
  Once: 'Una sola vez',
};
export const TAX_DEADLINE_RECURRENCES = Object.keys(
  TAX_DEADLINE_RECURRENCE_LABEL
) as TaxDeadlineRecurrence[];

export const TAX_DEADLINE_STATUSES: TaxDeadlineStatus[] = ['Pending', 'Filed', 'Paid'];

export const MONTH_NAMES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
] as const;

/** El nombre a mostrar: el tipo, o el nombre propio cuando es "Otro". */
export const taxDeadlineName = (d: { kind: TaxDeadlineKind; title: string | null }): string =>
  d.kind === 'Other' ? (d.title ?? 'Otro') : TAX_DEADLINE_KIND_LABEL[d.kind];

/** Qué no cumple la plantilla, con las mismas reglas que el backend; `null` si está bien. */
export function validateTaxDeadlineTemplate(input: TaxDeadlineTemplateInput): string | null {
  if (!TAX_DEADLINE_KINDS.includes(input.kind)) return 'Elegí qué vence.';
  if (!TAX_DEADLINE_RECURRENCES.includes(input.recurrence)) return 'Elegí cada cuánto se repite.';
  const title = input.title?.trim() ?? '';
  if (input.kind === 'Other' && !title) return 'Escribí qué vence.';
  if (title.length > TAX_DEADLINE_TITLE_MAX)
    return `El nombre no puede superar los ${TAX_DEADLINE_TITLE_MAX} caracteres.`;
  if (
    !Number.isInteger(input.noticeDays) ||
    input.noticeDays < 0 ||
    input.noticeDays > TAX_DEADLINE_MAX_NOTICE_DAYS
  )
    return `El aviso va de 0 a ${TAX_DEADLINE_MAX_NOTICE_DAYS} días antes.`;
  if (
    input.recurrence !== 'Once' &&
    (!Number.isInteger(input.dayOfMonth) || input.dayOfMonth! < 1 || input.dayOfMonth! > 31)
  )
    return 'El día del mes va de 1 a 31.';
  if (
    input.recurrence === 'Yearly' &&
    (!Number.isInteger(input.month) || input.month! < 1 || input.month! > 12)
  )
    return 'Elegí el mes del vencimiento anual.';
  if (
    input.recurrence === 'Once' &&
    (!input.onceDate || !/^\d{4}-\d{2}-\d{2}$/.test(input.onceDate))
  )
    return 'Elegí la fecha del vencimiento.';
  return null;
}

const pad = (n: number) => String(n).padStart(2, '0');
const iso = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;
const daysInMonth = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();

/**
 * Las próximas fechas en que vence, desde hoy (incluido), como las genera el backend: si el mes es más corto, cae el
 * último día. Para la vista previa del panel.
 */
export function nextTaxDeadlineDates(
  input: Pick<TaxDeadlineTemplateInput, 'recurrence' | 'dayOfMonth' | 'month' | 'onceDate'>,
  today: string,
  count = 3
): string[] {
  const [ty, tm] = today.split('-').map(Number);
  if (input.recurrence === 'Once')
    return input.onceDate && input.onceDate >= today ? [input.onceDate] : [];

  const day = input.dayOfMonth;
  if (!day || day < 1 || day > 31) return [];
  const dates: string[] = [];

  if (input.recurrence === 'Monthly') {
    let y = ty;
    let m = tm;
    while (dates.length < count) {
      const due = iso(y, m, Math.min(day, daysInMonth(y, m)));
      if (due >= today) dates.push(due);
      m += 1;
      if (m > 12) {
        m = 1;
        y += 1;
      }
    }
    return dates;
  }

  const month = input.month;
  if (!month || month < 1 || month > 12) return [];
  for (let y = ty; dates.length < count; y++) {
    const due = iso(y, month, Math.min(day, daysInMonth(y, month)));
    if (due >= today) dates.push(due);
  }
  return dates;
}

/** "Todos los meses, el 18 · avisa 7 días antes". */
export function taxDeadlineRuleLabel(t: TaxDeadlineTemplate): string {
  const notice =
    t.noticeDays === 0
      ? 'sin aviso previo'
      : `avisa ${t.noticeDays} ${t.noticeDays === 1 ? 'día' : 'días'} antes`;
  if (t.recurrence === 'Monthly') return `Todos los meses, el ${t.dayOfMonth} · ${notice}`;
  if (t.recurrence === 'Yearly')
    return `Todos los años, el ${t.dayOfMonth} de ${MONTH_NAMES[(t.month ?? 1) - 1]} · ${notice}`;
  const [y, m, d] = (t.onceDate ?? '').split('-').map(Number);
  return `Una sola vez, el ${d}/${m}/${y} · ${notice}`;
}

/** En qué grupo de la lista va un vencimiento. */
export type TaxDeadlineGroup = 'overdue' | 'dueSoon' | 'upcoming' | 'done';

export const TAX_DEADLINE_GROUP_TITLE: Record<TaxDeadlineGroup, string> = {
  overdue: 'Vencidos',
  dueSoon: 'Por vencer',
  upcoming: 'Próximos',
  done: 'Presentados y pagados',
};

export function taxDeadlineGroup(d: TaxDeadline): TaxDeadlineGroup {
  if (d.status !== 'Pending') return 'done';
  if (d.isOverdue) return 'overdue';
  if (d.isDueSoon) return 'dueSoon';
  return 'upcoming';
}

/** Los vencimientos en grupos, en el orden de la lista y sin los vacíos. */
export function groupTaxDeadlines(
  deadlines: TaxDeadline[]
): { group: TaxDeadlineGroup; deadlines: TaxDeadline[] }[] {
  const order: TaxDeadlineGroup[] = ['overdue', 'dueSoon', 'upcoming', 'done'];
  return order
    .map((group) => ({ group, deadlines: deadlines.filter((d) => taxDeadlineGroup(d) === group) }))
    .filter((g) => g.deadlines.length > 0);
}

/** "Venció hace 2 días", "Vence hoy", "Vence en 7 días", "Pagado". */
export function taxDeadlineWhenLabel(d: TaxDeadline): string {
  if (d.status === 'Paid') return 'Pagado';
  if (d.status === 'Filed') return 'Presentado';
  const days = d.daysUntilDue;
  if (days < -1) return `Venció hace ${-days} días`;
  if (days === -1) return 'Venció ayer';
  if (days === 0) return 'Vence hoy';
  if (days === 1) return 'Vence mañana';
  return `Vence en ${days} días`;
}

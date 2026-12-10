import type { ProfessionalRole } from './identity.model';

/** Qué documento del mes es (`TaxDocumentType` del backend). */
export type TaxDocumentType =
  | 'PurchaseInvoice'
  | 'SalesInvoice'
  | 'GrainSettlement'
  | 'Waybill'
  | 'BankStatement'
  | 'Contract'
  | 'Other';

/** En qué quedó (`TaxDocumentStatus` del backend). */
export type TaxDocumentStatus = 'Received' | 'Reviewed';

/** Un documento del mes (`TaxDocumentResponse`). */
export interface TaxDocument {
  id: string;
  /** `AAAA-MM`. */
  month: string;
  type: TaxDocumentType;
  description: string | null;
  checklistItemId: string | null;
  campaignId: string | null;
  lotId: string | null;
  hasFile: boolean;
  fileName: string | null;
  contentType: string | null;
  sizeBytes: number | null;
  status: TaxDocumentStatus;
  receivedBy: { name: string; role: ProfessionalRole | null };
  /** ISO, UTC. */
  receivedAt: string;
  reviewedAt: string | null;
}

/** Lo que se espera ese mes y si ya llegó (`ExpectedDocumentResponse`). */
export interface ExpectedDocument {
  id: string;
  type: TaxDocumentType;
  description: string | null;
  received: boolean;
  documentIds: string[];
}

/** En qué quedó el mes para el contador (`MonthlyCloseStatus` del backend). */
export type MonthlyCloseStatus = 'Pending' | 'InReview' | 'Closed';

export const MONTHLY_CLOSE_LABEL: Record<MonthlyCloseStatus, string> = {
  Pending: 'Pendiente',
  InReview: 'En revisión',
  Closed: 'Cerrado',
};
export const MONTHLY_CLOSE_STATUSES = Object.keys(MONTHLY_CLOSE_LABEL) as MonthlyCloseStatus[];

/** Los estados que se pueden elegir para un mes: el mes en curso todavía no se cierra. */
export const closeOptionsFor = (month: string, currentMonth: string): MonthlyCloseStatus[] =>
  month < currentMonth ? MONTHLY_CLOSE_STATUSES : ['Pending', 'InReview'];

/** Los documentos de un CUIT en un mes (`TaxDocumentMonthResponse`). */
export interface TaxDocumentMonth {
  month: string;
  currentMonth: string;
  expected: ExpectedDocument[];
  documents: TaxDocument[];
  expectedCount: number;
  receivedCount: number;
  missingCount: number;
  /** El cierre del mes; con el mes cerrado, sus documentos no cambian. */
  close: { status: MonthlyCloseStatus; changedAt: string | null };
}

/** Lo que se carga al subir o marcar recibido (`TaxDocumentRequest`). */
export interface TaxDocumentInput {
  month: string;
  type: TaxDocumentType;
  description: string | null;
  checklistItemId: string | null;
  lotId: string | null;
}

export const TAX_DOCUMENT_DESCRIPTION_MAX = 200;
export const EXPECTED_DOCUMENT_DESCRIPTION_MAX = 100;
export const TAX_DOCUMENT_MAX_BYTES = 10 * 1024 * 1024;
/** Lo que acepta el selector de archivos; el backend igual revisa el contenido. */
export const TAX_DOCUMENT_ACCEPT = 'application/pdf,image/jpeg,image/png,.pdf,.jpg,.jpeg,.png';

export const TAX_DOCUMENT_TYPE_LABEL: Record<TaxDocumentType, string> = {
  PurchaseInvoice: 'Facturas de compra',
  SalesInvoice: 'Facturas de venta',
  GrainSettlement: 'Liquidaciones de granos',
  Waybill: 'Cartas de porte',
  BankStatement: 'Extracto bancario',
  Contract: 'Contrato',
  Other: 'Otro',
};
export const TAX_DOCUMENT_TYPES = Object.keys(TAX_DOCUMENT_TYPE_LABEL) as TaxDocumentType[];

/** "Extracto bancario · Banco Nación", "Facturas de venta". */
export const taxDocumentName = (d: {
  type: TaxDocumentType;
  description: string | null;
}): string =>
  d.type === 'Other'
    ? (d.description ?? 'Otro')
    : d.description
      ? `${TAX_DOCUMENT_TYPE_LABEL[d.type]} · ${d.description}`
      : TAX_DOCUMENT_TYPE_LABEL[d.type];

const MONTHS = [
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
];

export const isTaxMonth = (value: unknown): value is string =>
  typeof value === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);

/** `2026-11` → `noviembre 2026`. */
export function taxMonthLabel(month: string): string {
  const [year, m] = month.split('-').map(Number);
  return `${MONTHS[m - 1]} ${year}`;
}

/** `2026-11` → `noviembre`. */
export const taxMonthName = (month: string): string => MONTHS[Number(month.slice(5, 7)) - 1];

/** El mes anterior o el siguiente: `2026-01` − 1 → `2025-12`. */
export function shiftTaxMonth(month: string, delta: number): string {
  const [year, m] = month.split('-').map(Number);
  const index = year * 12 + (m - 1) + delta;
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`;
}

/** "412 KB", "1,2 MB". */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
}

/** Lo que se puede revisar antes de mandar el archivo; el formato real lo revisa el backend por el contenido. */
export function validateTaxDocumentFile(file: { name: string; size: number }): string | null {
  if (file.size <= 0) return 'El archivo está vacío.';
  if (file.size > TAX_DOCUMENT_MAX_BYTES) return 'El archivo no puede pasar de 10 MB.';
  if (!/\.(pdf|jpe?g|png)$/i.test(file.name)) return 'Solo se aceptan archivos PDF, JPG o PNG.';
  return null;
}

/** Qué falta en los datos del documento, con las reglas del backend; `null` si está bien. */
export function validateTaxDocumentInput(input: TaxDocumentInput): string | null {
  if (!isTaxMonth(input.month)) return 'Elegí el mes.';
  if (!TAX_DOCUMENT_TYPES.includes(input.type)) return 'Elegí qué documento es.';
  const description = input.description?.trim() ?? '';
  if (input.type === 'Other' && !description) return 'Escribí qué documento es.';
  if (description.length > TAX_DOCUMENT_DESCRIPTION_MAX)
    return `La descripción no puede superar los ${TAX_DOCUMENT_DESCRIPTION_MAX} caracteres.`;
  return null;
}

/** Lo esperado del mes que todavía falta, del tipo elegido (para "Cubre lo esperado"). */
export const missingOfType = (month: TaxDocumentMonth, type: TaxDocumentType): ExpectedDocument[] =>
  month.expected.filter((e) => e.type === type && !e.received);

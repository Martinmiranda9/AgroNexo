import type { ProfessionalRole } from './identity.model';

/** Forma jurídica del titular de un CUIT (`TaxEntityType` del backend). */
export type TaxEntityType =
  | 'Individual'
  | 'DeFactoPartnership'
  | 'LimitedLiabilityCompany'
  | 'Corporation'
  | 'SimplifiedCorporation'
  | 'Trust';

/** Condición frente al IVA (`VatCondition` del backend). */
export type VatCondition = 'RegisteredTaxpayer' | 'Monotax' | 'Exempt';

/** Un CUIT que explota el campo, con sus datos fiscales y su participación (`FarmTaxEntityResponse`). */
export interface FarmTaxEntity {
  /** Id del CUIT: el mismo en todos los campos del productor donde está. */
  id: string;
  /** Los 11 dígitos, sin guiones. */
  cuit: string;
  /** Con guiones, para mostrar: 20-12345678-6. */
  formattedCuit: string;
  legalName: string;
  type: TaxEntityType;
  vatCondition: VatCondition;
  province: string | null;
  hasMultilateralAgreement: boolean;
  sharePercent: number;
  /** Semáforo fiscal del CUIT (M14.2). */
  status: TaxStatusSummary;
}

/** Estado del CUIT en el SISA (`SisaStatus` del backend). */
export type SisaStatus = 'State1' | 'State2' | 'State3' | 'Inactive' | 'NotRegistered';

/** Estado del RENSPA (`RenspaStatus` del backend). */
export type RenspaStatus = 'Current' | 'Expired' | 'Outdated';

/** Semáforo fiscal (`TaxTrafficLight` del backend). */
export type TaxTrafficLight = 'Green' | 'Orange' | 'Red';

/** Por qué el CUIT no está en verde (`TaxAlertReason` del backend). */
export type TaxAlertReason =
  | 'NeverChecked'
  | 'SisaState2'
  | 'SisaState3'
  | 'SisaInactive'
  | 'SisaNotRegistered'
  | 'RenspaExpired'
  | 'RenspaOutdated'
  | 'ElectronicAddressNotChecked'
  | 'StaleCheck';

/** Una consulta del estado fiscal (`TaxStatusRecordResponse`). */
export interface TaxStatusRecord {
  id: string;
  sisaStatus: SisaStatus;
  renspaStatus: RenspaStatus;
  electronicAddressChecked: boolean;
  /** `2026-11-03`: el día en que se consultó. */
  checkedOn: string;
  /** `role` es `null` cuando la cargó el productor. */
  recordedBy: { name: string; role: ProfessionalRole | null };
  createdAt: string;
}

/** El semáforo de hoy, sus motivos (del más grave al más leve) y la consulta vigente (`TaxStatusSummaryResponse`). */
export interface TaxStatusSummary {
  light: TaxTrafficLight;
  reasons: TaxAlertReason[];
  latest: TaxStatusRecord | null;
  daysSinceCheck: number | null;
}

/** Lo que carga el formulario de una consulta. */
export interface TaxStatusRecordInput {
  sisaStatus: SisaStatus;
  renspaStatus: RenspaStatus;
  electronicAddressChecked: boolean;
  checkedOn: string;
}

export const SISA_STATUS_LABEL: Record<SisaStatus, string> = {
  State1: 'Estado 1',
  State2: 'Estado 2',
  State3: 'Estado 3',
  Inactive: 'Inactivo',
  NotRegistered: 'No inscripto',
};

export const SISA_STATUSES = Object.keys(SISA_STATUS_LABEL) as SisaStatus[];

export const RENSPA_STATUS_LABEL: Record<RenspaStatus, string> = {
  Current: 'Vigente',
  Expired: 'Vencido',
  Outdated: 'Sin actualizar',
};

export const RENSPA_STATUSES = Object.keys(RENSPA_STATUS_LABEL) as RenspaStatus[];

export const TAX_LIGHT_LABEL: Record<TaxTrafficLight, string> = {
  Green: 'En orden',
  Orange: 'Para revisar',
  Red: 'Con problemas',
};

/** Qué explicarle al usuario por cada motivo. */
export const TAX_ALERT_REASON_TEXT: Record<TaxAlertReason, string> = {
  NeverChecked: 'Todavía nadie cargó el estado fiscal de este CUIT.',
  SisaState2: 'SISA en Estado 2: le retienen más IVA. Revisá qué observación tiene.',
  SisaState3: 'SISA en Estado 3: la retención más alta. Hay que regularizarlo antes de vender.',
  SisaInactive: 'SISA inactivo: no puede operar granos hasta reactivarlo.',
  SisaNotRegistered: 'No está inscripto en el SISA.',
  RenspaExpired: 'RENSPA vencido.',
  RenspaOutdated: 'RENSPA sin actualizar.',
  ElectronicAddressNotChecked: 'Falta revisar el domicilio fiscal electrónico.',
  StaleCheck: 'La última consulta tiene más de 30 días.',
};

/** Días de una consulta para que deje de estar al día (la misma regla que el backend). */
export const TAX_STALE_AFTER_DAYS = 30;

const RED_REASONS: TaxAlertReason[] = [
  'NeverChecked',
  'SisaState3',
  'SisaInactive',
  'SisaNotRegistered',
  'RenspaExpired',
];

/**
 * El semáforo que daría una consulta, para la vista previa del formulario. Es la misma regla que `TaxStatusEvaluator`
 * del backend, que es el que manda: rojo antes que naranja, en el mismo orden.
 */
export function evaluateTaxStatus(
  input: Omit<TaxStatusRecordInput, 'checkedOn'>,
  daysSinceCheck: number
): { light: TaxTrafficLight; reasons: TaxAlertReason[] } {
  const reasons: TaxAlertReason[] = [];
  if (input.sisaStatus === 'State2') reasons.push('SisaState2');
  if (input.sisaStatus === 'State3') reasons.push('SisaState3');
  if (input.sisaStatus === 'Inactive') reasons.push('SisaInactive');
  if (input.sisaStatus === 'NotRegistered') reasons.push('SisaNotRegistered');
  if (input.renspaStatus === 'Expired') reasons.push('RenspaExpired');
  if (input.renspaStatus === 'Outdated') reasons.push('RenspaOutdated');
  if (!input.electronicAddressChecked) reasons.push('ElectronicAddressNotChecked');
  if (daysSinceCheck > TAX_STALE_AFTER_DAYS) reasons.push('StaleCheck');

  const ordered = [
    ...reasons.filter((r) => RED_REASONS.includes(r)),
    ...reasons.filter((r) => !RED_REASONS.includes(r)),
  ];
  const light: TaxTrafficLight =
    ordered.length === 0 ? 'Green' : RED_REASONS.includes(ordered[0]) ? 'Red' : 'Orange';
  return { light, reasons: ordered };
}

/** Lo que carga el formulario. La participación no se pide: la interfaz muestra un CUIT por campo (100 %). */
export interface FarmTaxEntityInput {
  cuit: string;
  legalName: string;
  type: TaxEntityType;
  vatCondition: VatCondition;
  province: string | null;
  hasMultilateralAgreement: boolean;
}

/** Mismos límites que `FarmTaxEntityRequest` en el backend. */
export const LEGAL_NAME_MAX = 150;
export const TAX_PROVINCE_MAX = 100;

export const TAX_ENTITY_TYPE_LABEL: Record<TaxEntityType, string> = {
  Individual: 'Persona humana',
  DeFactoPartnership: 'Sociedad de hecho (SH)',
  LimitedLiabilityCompany: 'SRL',
  Corporation: 'SA',
  SimplifiedCorporation: 'SAS',
  Trust: 'Fideicomiso',
};

export const TAX_ENTITY_TYPES = Object.keys(TAX_ENTITY_TYPE_LABEL) as TaxEntityType[];

export const VAT_CONDITION_LABEL: Record<VatCondition, string> = {
  RegisteredTaxpayer: 'Responsable inscripto',
  Monotax: 'Monotributo',
  Exempt: 'Exento',
};

export const VAT_CONDITIONS = Object.keys(VAT_CONDITION_LABEL) as VatCondition[];

const CUIT_WEIGHTS = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];

/** Saca guiones, puntos y espacios. */
export const normalizeCuit = (cuit: string): string => cuit.replace(/[-.\s]/g, '');

/** 11 dígitos con el dígito verificador módulo 11 (la misma regla que el backend). */
export function isValidCuit(cuit: string): boolean {
  const digits = normalizeCuit(cuit);
  if (!/^\d{11}$/.test(digits)) return false;

  const sum = CUIT_WEIGHTS.reduce((total, weight, i) => total + Number(digits[i]) * weight, 0);
  let check = 11 - (sum % 11);
  if (check === 11) check = 0;
  return check !== 10 && check === Number(digits[10]);
}

/** 20123456786 → 20-12345678-6; si no tiene 11 dígitos, lo deja como vino. */
export function formatCuit(cuit: string): string {
  const digits = normalizeCuit(cuit);
  return /^\d{11}$/.test(digits)
    ? `${digits.slice(0, 2)}-${digits.slice(2, 10)}-${digits[10]}`
    : cuit;
}

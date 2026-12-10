import type { ProfessionalRole } from './identity.model';
import type { GeoPoint } from './farm.model';
import type {
  FarmActivity,
  FarmActivityStatus,
  FarmActivityType,
  IsoDate,
} from './farm-dashboard.model';

/** Quién ve una tarea: todo el equipo, o solo quien la creó, su responsable y el productor. */
export type FarmActivityVisibility = 'General' | 'Private';

/** Tipo de insumo de una orden (`FarmInputType`). */
export type FarmInputType =
  'Herbicide' | 'Insecticide' | 'Fungicide' | 'Fertilizer' | 'Seed' | 'Adjuvant';

/** l/ha, kg/ha, cc/ha o semillas/m² (`InputDoseUnit`). */
export type InputDoseUnit =
  'LitersPerHectare' | 'KilogramsPerHectare' | 'CubicCentimetersPerHectare' | 'SeedsPerSquareMeter';

/** Unidad del total de un insumo (dosis × hectáreas). */
export type InputTotalUnit = 'Liters' | 'Kilograms' | 'Seeds';

/** Responsable de una orden o tarea: alguien del equipo (`memberId`) o de afuera, escrito a mano. */
export interface WorkOrderAssignee {
  memberId: string | null;
  name: string;
  role: ProfessionalRole | null;
  isExternal: boolean;
}

/** Insumo de una orden: lo recomendado con su total para el lote y, al finalizar, lo aplicado. */
export interface WorkOrderInputLine {
  id: string;
  productName: string;
  type: FarmInputType;
  dose: number;
  doseUnit: InputDoseUnit;
  /** `null` si la orden no tiene lote. */
  totalAmount: number | null;
  totalUnit: InputTotalUnit;
  appliedDose: number | null;
  appliedTotalAmount: number | null;
  /** Aplicado contra recomendado: −0,1 = 10 % menos. */
  deviation: number | null;
  /** Se apartó un 10 % o más de lo recomendado. */
  deviatesFromRecommended: boolean;
}

export interface WorkOrderExecution {
  executedOn: IsoDate;
  executedHectares: number | null;
  note: string | null;
  hectaresDeviation: number | null;
  hectaresDeviateFromPlanned: boolean;
  /** Producción de una orden de cosecha: el cultivo cosechado, kg, humedad y kg/ha. */
  harvestLotCropId?: string | null;
  harvestedKg?: number | null;
  moisturePercent?: number | null;
  yieldKgPerHa?: number | null;
}

export interface WorkOrderStatusChange {
  fromStatus: FarmActivityStatus | null;
  toStatus: FarmActivityStatus;
  changedAt: string;
  /** El productor, un profesional o "Contratista (link)". */
  changedBy: string;
  viaShareLink: boolean;
}

/** Detalle de una orden o tarea (`GET …/activities/{id}`). */
export interface WorkOrderDetail extends FarmActivity {
  lotBoundaryCoordinates: GeoPoint[];
  statusHistory: WorkOrderStatusChange[];
  /** Se puede mandar por link al contratista: quien mira la puede corregir y sigue abierta. */
  canShare: boolean;
}

/** Insumo recomendado al crear o corregir una orden. */
export interface WorkOrderInputDraft {
  productName: string;
  type: FarmInputType;
  dose: number;
  doseUnit: InputDoseUnit;
}

/** Alta o corrección de una orden o tarea. */
export interface WorkOrderInput {
  type: FarmActivityType;
  title: string;
  notes: string | null;
  date: IsoDate;
  status: FarmActivityStatus;
  lotId: string | null;
  campaignId: string | null;
  plannedDate: IsoDate | null;
  assigneeMemberId: string | null;
  assigneeName: string | null;
  visibility: FarmActivityVisibility;
  inputs: WorkOrderInputDraft[];
}

/** Lo que realmente se hizo al cerrar una orden. */
export interface WorkOrderExecutionInput {
  executedOn: IsoDate;
  executedHectares: number | null;
  note: string | null;
  appliedInputs: { inputId: string; appliedDose: number }[];
  /** Producción de una orden de cosecha, en kg; sin dato, se finaliza sin producción. */
  harvestedKg?: number | null;
  moisturePercent?: number | null;
  /** El cultivo del lote cosechado; sin dato, el backend elige el de cosecha prevista más cerca. */
  harvestLotCropId?: string | null;
}

/** Link nuevo para el contratista: el token se ve una sola vez. */
export interface WorkOrderShareLink {
  token: string;
  /** `/o/{token}`. */
  path: string;
  expiresAt: string;
}

/** La orden como la ve el contratista desde el link, sin cuenta. */
export interface PublicWorkOrder {
  farmName: string;
  locality: string | null;
  type: FarmActivityType;
  title: string;
  notes: string | null;
  status: FarmActivityStatus;
  date: IsoDate;
  plannedDate: IsoDate | null;
  assigneeName: string | null;
  lotName: string | null;
  lotHectares: number | null;
  lotBoundaryCoordinates: GeoPoint[];
  inputs: WorkOrderInputLine[];
  hectaresWorked: number | null;
  expiresAt: string;
}

/** "Empecé" o "Terminé" desde el link. */
export interface PublicWorkOrderProgressInput {
  status: 'InProgress' | 'Completed';
  hectares: number | null;
  executedOn: IsoDate | null;
  note: string | null;
  appliedInputs: { inputId: string; appliedDose: number }[];
}

export type GetWorkOrderResult =
  | { status: 'ok'; order: WorkOrderDetail }
  | { status: 'not-found' }
  | { status: 'unauthorized' }
  | { status: 'unavailable' };

export type GetPublicWorkOrderResult =
  | { status: 'ok'; order: PublicWorkOrder }
  /** Link desconocido, vencido o de una orden ya finalizada: el backend no dice cuál. */
  | { status: 'not-found' }
  | { status: 'unavailable' };

/** Mismos límites que los DTOs del backend. */
export const ASSIGNEE_NAME_MAX = 120;
export const PRODUCT_NAME_MAX = 120;
export const WORK_ORDER_INPUTS_MAX = 20;

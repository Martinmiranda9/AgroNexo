import type { ProfessionalRole } from './identity.model';
import type { GeoPoint, Workspace } from './farm.model';
import type {
  FarmActivityVisibility,
  WorkOrderAssignee,
  WorkOrderExecution,
  WorkOrderInputLine,
} from './work-order.model';

/** Cultivos del backend (`CropType`). */
export type CropType =
  'Soybean' | 'Corn' | 'Wheat' | 'Sunflower' | 'Barley' | 'Sorghum' | 'Peanut' | 'Other';

/** Tipos de actividad del backend (`FarmActivityType`). */
export type FarmActivityType =
  | 'Sowing'
  | 'Spraying'
  | 'Fertilization'
  | 'Harvest'
  | 'Monitoring'
  | 'Visit'
  | 'Tillage'
  /** Tarea del equipo que no es agronómica (un vencimiento, un contrato): sin insumos ni hectáreas. */
  | 'Task'
  | 'Other';

/** Pendiente (orden o tarea que no empezó), Inicio, En proceso o Finalizado. */
export type FarmActivityStatus = 'Planned' | 'Started' | 'InProgress' | 'Completed';

/** Etapa de un cultivo según sus fechas. */
export type CropPhase = 'Sowing' | 'Growing' | 'Harvest';

/** Fecha sin hora, como la manda el backend: `2026-10-13`. */
export type IsoDate = string;

export interface Campaign {
  id: string;
  /** "2026/27". */
  name: string;
  startsOn: IsoDate;
  endsOn: IsoDate;
}

/** De primera o de segunda en el lote dentro de la campaña. */
export type CropSequence = 'First' | 'Second';

/** Unidad de la densidad de siembra. */
export type SeedingRateUnit = 'SeedsPerSquareMeter' | 'KilogramsPerHectare' | 'PlantsPerHectare';

export interface LotCrop {
  id: string;
  campaignId: string;
  crop: CropType;
  sequence: CropSequence;
  variety: string | null;
  seedingRate: number | null;
  seedingRateUnit: SeedingRateUnit | null;
  plannedHectares: number;
  plannedSowingDate: IsoDate | null;
  sowingDate: IsoDate | null;
  expectedHarvestDate: IsoDate | null;
  phase: CropPhase;
}

export interface LotLastLabor {
  type: FarmActivityType;
  status: FarmActivityStatus;
  date: IsoDate;
}

/** Etiqueta libre de los lotes del campo ("Alquilado", "Ambiente bajo"). Sin color: se distinguen por el nombre. */
export interface LotTag {
  id: string;
  name: string;
}

/** Quién creó o corrigió un lote: `role` es `null` si fue el productor. */
export interface LotEditor {
  name: string;
  role: ProfessionalRole | null;
}

export interface Lot {
  id: string;
  name: string;
  /** Las declaradas al cargar el lote; el dibujo no las cambia. */
  hectares: number;
  crops: LotCrop[];
  /** Ubicación dibujada en el mapa (anillo cerrado), solo referencia. Vacía si no se dibujó. */
  boundaryCoordinates: GeoPoint[];
  createdBy: LotEditor;
  /** Quién dibujó o corrigió la forma por última vez; `null` si no tiene forma. */
  boundaryEditedBy: LotEditor | null;
  boundaryEditedAt: string | null;
  /** Etiquetas del lote, por nombre. */
  tags: LotTag[];
  /** Solo en el tablero: última labor de campo de la campaña. */
  lastLabor: LotLastLabor | null;
}

export interface FarmActivity {
  id: string;
  date: IsoDate;
  type: FarmActivityType;
  title: string;
  notes: string | null;
  status: FarmActivityStatus;
  completedAt: string | null;
  hectaresWorked: number | null;
  createdAt: string;
  campaignId: string | null;
  /** Con las hectáreas declaradas del lote (los totales de insumos salen de ahí). */
  lot: { id: string; name: string; hectares: number } | null;
  /** `role` es `null` cuando la registró el productor. */
  author: { name: string; role: ProfessionalRole | null };
  /** El productor dueño o quien la registró: la corrige o la borra. */
  canEdit: boolean;
  /** Además del que la puede corregir, su responsable del equipo. */
  canChangeStatus: boolean;
  /** Tiene responsable, fecha planificada o insumos (y no es una tarea): en la interfaz es una orden. */
  isWorkOrder: boolean;
  /** Para cuándo está la orden, o cuándo vence la tarea. */
  plannedDate: IsoDate | null;
  assignee: WorkOrderAssignee | null;
  visibility: FarmActivityVisibility;
  inputs: WorkOrderInputLine[];
  /** Lo que realmente se hizo; `null` mientras no se cargó. */
  execution: WorkOrderExecution | null;
}

export interface LaborProgress {
  type: FarmActivityType;
  hectaresWorked: number;
  hectaresPlanned: number;
  /** Entre 0 y 1. */
  progress: number;
}

export interface CropSurface {
  crop: CropType;
  hectares: number;
  lotCount: number;
}

export interface TimelinePlanting {
  lotId: string;
  lotName: string;
  crop: CropType;
  sowingDate: IsoDate | null;
  expectedHarvestDate: IsoDate | null;
  phase: CropPhase;
}

export interface CampaignTimeline {
  campaignId: string;
  name: string;
  startsOn: IsoDate;
  endsOn: IsoDate;
  today: IsoDate;
  /** Entre 0 y 1. */
  progress: number;
  plantings: TimelinePlanting[];
  nextHarvest: { lotName: string; crop: CropType; date: IsoDate; daysLeft: number } | null;
}

export interface WeeklySummary {
  from: IsoDate;
  to: IsoDate;
  activitiesCreated: number;
  activitiesCompleted: number;
  newMembers: number;
  highlights: FarmActivity[];
}

/** Tablero compartido del campo (`GET /api/v1/farms/{id}/dashboard`). */
export interface FarmDashboard {
  workspace: Workspace;
  campaigns: Campaign[];
  selectedCampaignId: string | null;
  kpis: {
    totalHectares: number;
    teamSize: number;
    teamRoleCount: number;
    lotCount: number;
    lotHectares: number;
    cropCount: number;
    openActivities: number;
  };
  cropSurfaces: CropSurface[];
  lots: Lot[];
  /** Etiquetas de lotes del campo, por nombre. */
  lotTags: LotTag[];
  /** Quien mira crea lotes y dibuja su forma: el productor dueño o el ingeniero agrónomo del equipo. */
  canEditLots: boolean;
  laborProgress: LaborProgress[];
  timeline: CampaignTimeline | null;
  recentActivities: FarmActivity[];
  weeklySummary: WeeklySummary;
}

export type GetFarmDashboardResult =
  | { status: 'ok'; dashboard: FarmDashboard }
  | { status: 'not-found' }
  | { status: 'unauthorized' }
  | { status: 'unavailable' };

export type GetFarmActivitiesResult =
  | { status: 'ok'; activities: FarmActivity[] }
  | { status: 'not-found' }
  | { status: 'unauthorized' }
  | { status: 'unavailable' };

/** Resultado de las altas y cambios del tablero. */
export type FarmMutationResult<T> =
  | { status: 'ok'; data: T }
  /** Datos fuera de las reglas (400); `message` es el detalle del backend, en español. */
  | { status: 'invalid'; message: string | null }
  /** Ya existe (409): campaña o lote con el mismo nombre, cultivo repetido. */
  | { status: 'conflict'; message: string | null }
  | { status: 'forbidden' }
  | { status: 'not-found' }
  | { status: 'unauthorized' }
  | { status: 'unavailable' };

export interface CampaignInput {
  name: string;
  startsOn: IsoDate;
  endsOn: IsoDate;
}

/** Un lote con sus hectáreas declaradas y, si se dibujó, su ubicación en el mapa (solo referencia). */
export interface LotInput {
  name: string;
  hectares: number;
  boundaryCoordinates?: GeoPoint[];
}

/** Unificar lotes: la forma la calcula el backend; las hectáreas las declara quien unifica. */
export interface MergeLotsInput {
  lotIds: string[];
  name: string;
  hectares: number;
}

export interface LotCropInput {
  campaignId: string;
  crop: CropType;
  sowingDate: IsoDate | null;
  expectedHarvestDate: IsoDate | null;
}

/** Mismos límites que los DTOs del backend. */
export const LOT_NAME_MAX = 100;
export const LOT_TAG_NAME_MAX = 50;
/** Lotes por importación (mismo tope que `ImportLotsRequest`). */
export const LOT_IMPORT_MAX = 200;
export const ACTIVITY_TITLE_MAX = 120;
export const ACTIVITY_NOTES_MAX = 500;

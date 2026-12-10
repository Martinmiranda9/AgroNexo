import type { CropSequence, CropType, IsoDate, SeedingRateUnit } from './farm-dashboard.model';

/**
 * Un cultivo del plan con lo que va sembrado, según las actividades de Siembra del lote en proceso o finalizadas
 * (`GET /api/v1/farms/{id}/campaigns/{campaignId}/plan`).
 */
export interface CampaignPlanEntry {
  id: string;
  lotId: string;
  crop: CropType;
  sequence: CropSequence;
  variety: string | null;
  seedingRate: number | null;
  seedingRateUnit: SeedingRateUnit | null;
  plannedHectares: number;
  /** Las hectáreas planificadas superan las del lote: solo un aviso. */
  exceedsLotHectares: boolean;
  plannedSowingDate: IsoDate | null;
  expectedHarvestDate: IsoDate | null;
  /** Rinde esperado en kg/ha, para el presupuesto; `null` (o sin dato) si no se cargó. */
  expectedYieldKgPerHa?: number | null;
  /** Primera siembra en proceso o finalizada; `null` si todavía no se sembró. */
  actualSowingDate: IsoDate | null;
  sownHectares: number;
  /** Entre 0 y 1. */
  progress: number;
  isSown: boolean;
}

export interface CampaignPlanLot {
  lotId: string;
  lotName: string;
  lotHectares: number;
  /** Primero el de primera. */
  entries: CampaignPlanEntry[];
}

export interface CampaignPlan {
  campaignId: string;
  campaignName: string;
  /** El productor dueño o el agrónomo del equipo, con el campo sin archivar. */
  canEdit: boolean;
  /** Cambiar el cultivo o sacar uno ya sembrado: solo el productor dueño. */
  canChangeSownCrops: boolean;
  lots: CampaignPlanLot[];
  cropTotals: { crop: CropType; plannedHectares: number; lotCount: number }[];
  /** Variedades ya cargadas en el campo, por cultivo (para sugerirlas). */
  varieties: { crop: CropType; varieties: string[] }[];
}

/** Planificado contra sembrado (`GET …/plan-progress`). */
export interface CampaignPlanProgress {
  campaignId: string;
  plannedHectares: number;
  sownHectares: number;
  /** Entre 0 y 1. */
  progress: number;
  crops: { crop: CropType; plannedHectares: number; sownHectares: number; progress: number }[];
}

/** Plan sugerido a partir de otra campaña (`GET …/plan/suggestions`). No guarda nada. */
export interface CampaignPlanSuggestion {
  /** `null` si no hay una campaña anterior. */
  sourceCampaignId: string | null;
  sourceCampaignName: string | null;
  entries: CampaignPlanSuggestedEntry[];
}

export interface CampaignPlanSuggestedEntry {
  lotId: string;
  lotName: string;
  lotHectares: number;
  sourceCrop: CropType;
  crop: CropType;
  sequence: CropSequence;
  /** El cultivo cambió por la rotación sugerida (soja ↔ maíz). */
  rotated: boolean;
  variety: string | null;
  seedingRate: number | null;
  seedingRateUnit: SeedingRateUnit | null;
  plannedHectares: number;
  plannedSowingDate: IsoDate | null;
  expectedHarvestDate: IsoDate | null;
  /** El de la campaña de origen; vacío si el cultivo rota. */
  expectedYieldKgPerHa: number | null;
}

/** El plan de un cultivo, completo: sin hectáreas, el backend toma las del lote. */
export interface CampaignPlanEntryInput {
  crop: CropType;
  sequence: CropSequence;
  variety: string | null;
  seedingRate: number | null;
  seedingRateUnit: SeedingRateUnit | null;
  plannedHectares: number | null;
  plannedSowingDate: IsoDate | null;
  expectedHarvestDate: IsoDate | null;
  /** Rinde esperado en kg/ha (opcional). */
  expectedYieldKgPerHa: number | null;
}

export interface NewCampaignPlanEntryInput extends CampaignPlanEntryInput {
  lotId: string;
}

export type GetCampaignPlanResult =
  | { status: 'ok'; plan: CampaignPlan; progress: CampaignPlanProgress }
  | { status: 'not-found' }
  | { status: 'unauthorized' }
  | { status: 'unavailable' };

export type GetCampaignPlanSuggestionResult =
  | { status: 'ok'; suggestion: CampaignPlanSuggestion }
  | { status: 'not-found' }
  | { status: 'unauthorized' }
  | { status: 'unavailable' };

/** Mismos límites que `CampaignPlanEntryRequest` y `CampaignPlanBatchRequest`. */
export const VARIETY_MAX = 80;
export const EXPECTED_YIELD_MAX = 100_000;
export const PLAN_BATCH_MAX = 200;

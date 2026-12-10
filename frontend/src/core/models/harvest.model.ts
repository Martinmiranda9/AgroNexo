import type { CropSequence, CropType, IsoDate } from './farm-dashboard.model';

/** De dónde sale el rinde: todavía no hay, de las órdenes de cosecha o cargado a mano (que manda). */
export type HarvestSource = 'None' | 'Orders' | 'Manual';

/** Un cultivo del plan con lo cosechado (`GET /api/v1/farms/{id}/campaigns/{campaignId}/harvest`). */
export interface HarvestEntry {
  lotCropId: string;
  lotId: string;
  lotName: string;
  crop: CropType;
  sequence: CropSequence;
  variety: string | null;
  plannedHectares: number;
  expectedYieldKgPerHa: number | null;
  /** Rinde esperado por hectáreas planificadas, en kg. */
  expectedProductionKg: number | null;
  source: HarvestSource;
  harvestedHectares: number | null;
  totalYieldKg: number | null;
  yieldKgPerHa: number | null;
  moisturePercent: number | null;
  harvestedOn: IsoDate | null;
  /** Órdenes de cosecha finalizadas con producción (cuentan solo si no hay carga a mano). */
  orderCount: number;
  /** kg/ha logrados contra el esperado: 0,1 = 10 % más. */
  yieldDeviation: number | null;
}

export interface HarvestCropTotal {
  crop: CropType;
  plannedHectares: number;
  harvestedHectares: number;
  totalYieldKg: number;
  /** Promedio ponderado por hectáreas cosechadas; `null` si no se cosechó nada. */
  yieldKgPerHa: number | null;
  expectedProductionKg: number | null;
  lotCount: number;
  harvestedLotCount: number;
}

export interface CampaignHarvest {
  campaignId: string;
  campaignName: string;
  /** El productor dueño o el agrónomo, con el campo sin archivar. */
  canEdit: boolean;
  entries: HarvestEntry[];
  crops: HarvestCropTotal[];
}

/** La producción se carga en toneladas totales o en kg por hectárea: una de las dos. */
export type HarvestAmountMode = 'tonnes' | 'kgPerHa';

/** Cosecha cargada a mano; sin hectáreas, el backend toma las planificadas. */
export interface HarvestInput {
  harvestedHectares: number | null;
  mode: HarvestAmountMode;
  amount: number;
  moisturePercent: number | null;
  harvestedOn: IsoDate;
}

export type GetCampaignHarvestResult =
  | { status: 'ok'; harvest: CampaignHarvest }
  | { status: 'not-found' }
  | { status: 'unauthorized' }
  | { status: 'unavailable' };

/** Mismos límites que `HarvestRequest` y `ExecuteFarmActivityRequest`. */
export const HARVEST_HECTARES_MAX = 1_000_000;
export const HARVEST_KG_MAX = 1_000_000_000;
export const YIELD_KG_PER_HA_MAX = 100_000;
export const MOISTURE_MAX = 100;

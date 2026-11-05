import type {
  CampaignPlan,
  CampaignPlanEntry,
  CampaignPlanLot,
} from '@/core/models/campaign-plan.model';
import type {
  Campaign,
  CropSequence,
  CropType,
  SeedingRateUnit,
} from '@/core/models/farm-dashboard.model';
import { numberLabel } from './dashboard-view';

export const SEQUENCE_LABEL: Record<CropSequence, string> = {
  First: 'Primera',
  Second: 'Segunda',
};

export const SEQUENCE_OPTIONS: CropSequence[] = ['First', 'Second'];

export const SEEDING_UNIT_LABEL: Record<SeedingRateUnit, string> = {
  SeedsPerSquareMeter: 'semillas/m²',
  KilogramsPerHectare: 'kg/ha',
  PlantsPerHectare: 'plantas/ha',
};

const SEEDING_UNIT_SHORT: Record<SeedingRateUnit, string> = {
  SeedsPerSquareMeter: 'sem/m²',
  KilogramsPerHectare: 'kg/ha',
  PlantsPerHectare: 'pl/ha',
};

export const SEEDING_UNIT_OPTIONS: SeedingRateUnit[] = [
  'SeedsPerSquareMeter',
  'KilogramsPerHectare',
  'PlantsPerHectare',
];

/** Unidad con la que se suele medir cada cultivo: la que arranca elegida al planificarlo. */
export const DEFAULT_SEEDING_UNIT: Record<CropType, SeedingRateUnit> = {
  Soybean: 'SeedsPerSquareMeter',
  Corn: 'PlantsPerHectare',
  Sunflower: 'PlantsPerHectare',
  Wheat: 'KilogramsPerHectare',
  Barley: 'KilogramsPerHectare',
  Sorghum: 'KilogramsPerHectare',
  Peanut: 'KilogramsPerHectare',
  Other: 'SeedsPerSquareMeter',
};

/** "30 sem/m²"; sin densidad, "—". */
export const seedingRateLabel = (
  entry: Pick<CampaignPlanEntry, 'seedingRate' | 'seedingRateUnit'>
) =>
  entry.seedingRate !== null && entry.seedingRateUnit
    ? `${numberLabel(entry.seedingRate)} ${SEEDING_UNIT_SHORT[entry.seedingRateUnit]}`
    : '—';

/** Una fila por cultivo del plan, con su lote; los lotes sin plan quedan con `entry: null`. */
export interface PlanRow {
  lot: CampaignPlanLot;
  entry: CampaignPlanEntry | null;
}

export const planRows = (plan: CampaignPlan): PlanRow[] =>
  plan.lots.flatMap((lot): PlanRow[] =>
    lot.entries.length > 0 ? lot.entries.map((entry) => ({ lot, entry })) : [{ lot, entry: null }]
  );

export const hasPlannedEntries = (plan: CampaignPlan): boolean =>
  plan.lots.some((lot) => lot.entries.length > 0);

/** La campaña que empieza justo antes: la base que sugiere "Usar … como base". */
export const previousCampaign = (
  campaigns: Campaign[],
  current: Campaign | null
): Campaign | null =>
  current
    ? (campaigns
        .filter((c) => c.startsOn < current.startsOn)
        .sort((a, b) => b.startsOn.localeCompare(a.startsOn))[0] ?? null)
    : null;

/** "1 lote", "4 lotes". */
export const lotCountLabel = (count: number): string => (count === 1 ? '1 lote' : `${count} lotes`);

/** "1 cultivo", "7 cultivos". */
export const entryCountLabel = (count: number): string =>
  count === 1 ? '1 cultivo' : `${count} cultivos`;

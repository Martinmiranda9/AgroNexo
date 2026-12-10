'use server';

import { getBackendToken } from '@/core/auth/server';
import {
  EXPECTED_YIELD_MAX,
  PLAN_BATCH_MAX,
  VARIETY_MAX,
  type CampaignPlan,
  type CampaignPlanEntry,
  type CampaignPlanEntryInput,
  type CampaignPlanProgress,
  type CampaignPlanSuggestion,
  type GetCampaignPlanResult,
  type GetCampaignPlanSuggestionResult,
  type NewCampaignPlanEntryInput,
} from '@/core/models/campaign-plan.model';
import type { FarmMutationResult } from '@/core/models/farm-dashboard.model';
import { farmMutation, farmQuery, isGuid } from './farm-dashboard-request';

const planPath = (farmId: string, campaignId: string) =>
  `/api/v1/farms/${farmId}/campaigns/${campaignId}`;

/**
 * Plan de la campaña por lote y planificado contra sembrado (`GET …/plan` y `GET …/plan-progress`), para todo el
 * equipo.
 */
export async function getCampaignPlanAction(
  farmId: string,
  campaignId: string
): Promise<GetCampaignPlanResult> {
  if (!isGuid(farmId) || !isGuid(campaignId)) return { status: 'not-found' };

  const token = await getBackendToken();
  if (!token) return { status: 'unauthorized' };

  try {
    const [plan, progress] = await Promise.all([
      farmQuery<CampaignPlan>(`${planPath(farmId, campaignId)}/plan`, token),
      farmQuery<CampaignPlanProgress>(`${planPath(farmId, campaignId)}/plan-progress`, token),
    ]);
    if (plan.status !== 'ok') return { status: plan.status };
    if (progress.status !== 'ok') return { status: progress.status };
    return { status: 'ok', plan: plan.data, progress: progress.data };
  } catch {
    return { status: 'unavailable' };
  }
}

/** Plan sugerido a partir de la campaña anterior, con la rotación soja ↔ maíz. No guarda nada. */
export async function getCampaignPlanSuggestionAction(
  farmId: string,
  campaignId: string
): Promise<GetCampaignPlanSuggestionResult> {
  if (!isGuid(farmId) || !isGuid(campaignId)) return { status: 'not-found' };

  const token = await getBackendToken();
  if (!token) return { status: 'unauthorized' };

  try {
    const result = await farmQuery<CampaignPlanSuggestion>(
      `${planPath(farmId, campaignId)}/plan/suggestions`,
      token
    );
    return result.status === 'ok'
      ? { status: 'ok', suggestion: result.data }
      : { status: result.status };
  } catch {
    return { status: 'unavailable' };
  }
}

/** Rinde esperado válido (mayor a cero y dentro del tope del backend) o `null`. */
const positiveOrNull = (value: number | null | undefined) =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 && value <= EXPECTED_YIELD_MAX
    ? value
    : null;

/** Lo que viaja al backend: textos recortados y vacíos como `null`. */
function planBody(input: CampaignPlanEntryInput) {
  const variety = input.variety?.trim().slice(0, VARIETY_MAX) || null;
  const finite = (value: number | null) =>
    value !== null && Number.isFinite(value) ? value : null;
  const seedingRate = finite(input.seedingRate);

  return {
    crop: input.crop,
    sequence: input.sequence,
    variety,
    seedingRate,
    seedingRateUnit: seedingRate === null ? null : input.seedingRateUnit,
    plannedHectares: finite(input.plannedHectares),
    plannedSowingDate: input.plannedSowingDate || null,
    expectedHarvestDate: input.expectedHarvestDate || null,
    expectedYieldKgPerHa: positiveOrNull(input.expectedYieldKgPerHa),
  };
}

const validEntry = (input: CampaignPlanEntryInput | null | undefined) =>
  Boolean(input?.crop && input.sequence);

/** El productor dueño o el agrónomo del equipo planifican un cultivo en un lote. */
export async function addCampaignPlanEntryAction(
  farmId: string,
  campaignId: string,
  input: NewCampaignPlanEntryInput
): Promise<FarmMutationResult<CampaignPlanEntry>> {
  if (!isGuid(farmId) || !isGuid(campaignId)) return { status: 'not-found' };
  if (!isGuid(input?.lotId) || !validEntry(input)) return { status: 'invalid', message: null };

  return farmMutation<CampaignPlanEntry>(`${planPath(farmId, campaignId)}/plan`, 'POST', {
    lotId: input.lotId,
    ...planBody(input),
  });
}

/** Varios cultivos de una vez (la campaña anterior como base): todos o ninguno. */
export async function addCampaignPlanEntriesAction(
  farmId: string,
  campaignId: string,
  inputs: NewCampaignPlanEntryInput[]
): Promise<FarmMutationResult<CampaignPlanEntry[]>> {
  if (!isGuid(farmId) || !isGuid(campaignId)) return { status: 'not-found' };
  if (
    !Array.isArray(inputs) ||
    inputs.length === 0 ||
    inputs.length > PLAN_BATCH_MAX ||
    inputs.some((input) => !isGuid(input?.lotId) || !validEntry(input))
  ) {
    return { status: 'invalid', message: null };
  }

  return farmMutation<CampaignPlanEntry[]>(`${planPath(farmId, campaignId)}/plan/batch`, 'POST', {
    entries: inputs.map((input) => ({ lotId: input.lotId, ...planBody(input) })),
  });
}

/** Corrige el plan de un cultivo; cambiar el cultivo de un lote ya sembrado es solo del productor. */
export async function updateCampaignPlanEntryAction(
  farmId: string,
  campaignId: string,
  entryId: string,
  input: CampaignPlanEntryInput
): Promise<FarmMutationResult<CampaignPlanEntry>> {
  if (!isGuid(farmId) || !isGuid(campaignId) || !isGuid(entryId)) return { status: 'not-found' };
  if (!validEntry(input)) return { status: 'invalid', message: null };

  return farmMutation<CampaignPlanEntry>(
    `${planPath(farmId, campaignId)}/plan/${entryId}`,
    'PUT',
    planBody(input)
  );
}

/** Saca un cultivo del plan; si ya se sembró, solo el productor. */
export async function deleteCampaignPlanEntryAction(
  farmId: string,
  campaignId: string,
  entryId: string
): Promise<FarmMutationResult<void>> {
  if (!isGuid(farmId) || !isGuid(campaignId) || !isGuid(entryId)) return { status: 'not-found' };

  return farmMutation<void>(`${planPath(farmId, campaignId)}/plan/${entryId}`, 'DELETE');
}

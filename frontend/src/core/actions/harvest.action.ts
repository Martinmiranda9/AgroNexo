'use server';

import { getBackendToken } from '@/core/auth/server';
import type { FarmMutationResult } from '@/core/models/farm-dashboard.model';
import {
  HARVEST_HECTARES_MAX,
  HARVEST_KG_MAX,
  MOISTURE_MAX,
  YIELD_KG_PER_HA_MAX,
  type CampaignHarvest,
  type GetCampaignHarvestResult,
  type HarvestEntry,
  type HarvestInput,
} from '@/core/models/harvest.model';
import { farmMutation, farmQuery, isGuid, isPositiveNumber } from './farm-dashboard-request';

const harvestPath = (farmId: string, campaignId: string) =>
  `/api/v1/farms/${farmId}/campaigns/${campaignId}/harvest`;

/** Rinde por lote de la campaña (`GET …/harvest`), para todo el equipo. */
export async function getCampaignHarvestAction(
  farmId: string,
  campaignId: string
): Promise<GetCampaignHarvestResult> {
  if (!isGuid(farmId) || !isGuid(campaignId)) return { status: 'not-found' };

  const token = await getBackendToken();
  if (!token) return { status: 'unauthorized' };

  try {
    const result = await farmQuery<CampaignHarvest>(harvestPath(farmId, campaignId), token);
    return result.status === 'ok'
      ? { status: 'ok', harvest: result.data }
      : { status: result.status };
  } catch {
    return { status: 'unavailable' };
  }
}

/** Lo que viaja al backend: kg totales (de toneladas) o kg/ha, nunca los dos. */
function harvestBody(input: HarvestInput) {
  const moisture =
    input.moisturePercent !== null && Number.isFinite(input.moisturePercent)
      ? input.moisturePercent
      : null;

  return {
    harvestedHectares: input.harvestedHectares,
    totalYieldKg: input.mode === 'tonnes' ? Math.round(input.amount * 1000 * 100) / 100 : null,
    yieldKgPerHa: input.mode === 'kgPerHa' ? input.amount : null,
    moisturePercent: moisture,
    harvestedOn: input.harvestedOn,
  };
}

function validHarvest(input: HarvestInput | null | undefined): input is HarvestInput {
  if (!input?.harvestedOn || !isPositiveNumber(input.amount)) return false;
  if (input.mode !== 'tonnes' && input.mode !== 'kgPerHa') return false;
  const max = input.mode === 'tonnes' ? HARVEST_KG_MAX / 1000 : YIELD_KG_PER_HA_MAX;
  if (input.amount > max) return false;
  if (
    input.harvestedHectares !== null &&
    (!isPositiveNumber(input.harvestedHectares) || input.harvestedHectares > HARVEST_HECTARES_MAX)
  )
    return false;
  return (
    input.moisturePercent === null ||
    (Number.isFinite(input.moisturePercent) &&
      input.moisturePercent >= 0 &&
      input.moisturePercent <= MOISTURE_MAX)
  );
}

/** El productor o el agrónomo cargan o corrigen a mano la cosecha de un cultivo; manda sobre las órdenes. */
export async function recordHarvestAction(
  farmId: string,
  campaignId: string,
  lotCropId: string,
  input: HarvestInput
): Promise<FarmMutationResult<HarvestEntry>> {
  if (!isGuid(farmId) || !isGuid(campaignId) || !isGuid(lotCropId)) return { status: 'not-found' };
  if (!validHarvest(input)) return { status: 'invalid', message: null };

  return farmMutation<HarvestEntry>(
    `${harvestPath(farmId, campaignId)}/${lotCropId}`,
    'PUT',
    harvestBody(input)
  );
}

/** Borra la carga a mano: el cultivo vuelve a sumar lo de sus órdenes de cosecha. */
export async function clearHarvestAction(
  farmId: string,
  campaignId: string,
  lotCropId: string
): Promise<FarmMutationResult<HarvestEntry>> {
  if (!isGuid(farmId) || !isGuid(campaignId) || !isGuid(lotCropId)) return { status: 'not-found' };

  return farmMutation<HarvestEntry>(`${harvestPath(farmId, campaignId)}/${lotCropId}`, 'DELETE');
}

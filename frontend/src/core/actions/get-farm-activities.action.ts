'use server';

import { getBackendToken } from '@/core/auth/server';
import type { FarmActivity, GetFarmActivitiesResult } from '@/core/models/farm-dashboard.model';
import { farmQuery, isGuid } from './farm-dashboard-request';

/** El máximo que acepta el backend por página (`FarmActivityFilterRequest`). */
const PAGE_SIZE = 50;

interface ActivitiesPage {
  items: FarmActivity[];
  totalPages: number;
}

/**
 * Todas las actividades de una campaña (`GET /api/v1/farms/{id}/activities`), de la más nueva a la más vieja. Recorre
 * las páginas del backend para que la solapa Actividades filtre, busque y cuente sobre el total y no sobre un recorte.
 * Sin campaña trae las de todo el campo.
 */
export async function getFarmActivitiesAction(
  farmId: string,
  campaignId: string | null
): Promise<GetFarmActivitiesResult> {
  if (!isGuid(farmId)) return { status: 'not-found' };

  const token = await getBackendToken();
  if (!token) return { status: 'unauthorized' };

  const campaign = isGuid(campaignId) ? `&campaignId=${campaignId}` : '';
  const activities: FarmActivity[] = [];

  try {
    for (let page = 1; ; page++) {
      const result = await farmQuery<ActivitiesPage>(
        `/api/v1/farms/${farmId}/activities?pageNumber=${page}&pageSize=${PAGE_SIZE}${campaign}`,
        token
      );
      if (result.status !== 'ok') return { status: result.status };

      activities.push(...result.data.items);
      if (page >= result.data.totalPages) break;
    }
    return { status: 'ok', activities };
  } catch {
    return { status: 'unavailable' };
  }
}

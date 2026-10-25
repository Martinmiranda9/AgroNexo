'use server';

import { API_ORIGIN } from '@/core/config/api';
import { getBackendToken } from '@/core/auth/server';
import type {
  GetProfessionalProfileResult,
  PublicProfessionalProfile,
} from '@/core/models/professional.model';

/** Perfil público de un profesional (`GET /api/v1/professionals/{publicId}`), para cualquier usuario logueado. */
export async function getProfessionalProfileAction(
  publicId: number
): Promise<GetProfessionalProfileResult> {
  if (!Number.isSafeInteger(publicId) || publicId <= 0) return { status: 'not-found' };

  const token = await getBackendToken();
  if (!token) return { status: 'unauthorized' };

  try {
    const res = await fetch(`${API_ORIGIN}/api/v1/professionals/${publicId}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });

    if (res.ok) return { status: 'ok', profile: (await res.json()) as PublicProfessionalProfile };
    if (res.status === 401) return { status: 'unauthorized' };
    if (res.status === 404) return { status: 'not-found' };
    return { status: 'unavailable' };
  } catch {
    return { status: 'unavailable' };
  }
}

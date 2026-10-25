'use server';

import { API_ORIGIN } from '@/core/config/api';
import { getBackendToken } from '@/core/auth/server';
import type {
  GetOwnProfessionalProfileResult,
  OwnProfessionalProfile,
} from '@/core/models/professional.model';
import { findLocationCodes } from '@/shared/utils/geo';

/** Perfil propio del profesional logueado (`GET /api/v1/professionals/me`), listo para "Editar perfil". */
export async function getOwnProfessionalProfileAction(): Promise<GetOwnProfessionalProfileResult> {
  const token = await getBackendToken();
  if (!token) return { status: 'unauthorized' };

  try {
    const res = await fetch(`${API_ORIGIN}/api/v1/professionals/me`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (res.status === 401 || res.status === 403) return { status: 'unauthorized' };
    if (!res.ok) return { status: 'unavailable' };

    const profile = (await res.json()) as OwnProfessionalProfile;
    const codes = await findLocationCodes(profile.country, profile.province);
    return { status: 'ok', profile, ...codes };
  } catch {
    return { status: 'unavailable' };
  }
}

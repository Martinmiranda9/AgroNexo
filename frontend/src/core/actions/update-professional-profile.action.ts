'use server';

import { API_ORIGIN } from '@/core/config/api';
import { getBackendToken } from '@/core/auth/server';
import type {
  CropType,
  EditProfessionalProfileInput,
  OwnProfessionalProfile,
  UpdateProfessionalProfileResult,
} from '@/core/models/professional.model';
import { AR_PROVINCES } from '@/shared/constants/coverage';
import { NEED_TOPIC_LABELS } from '@/shared/constants/need-labels';
import { buildCoveragePolygon, findPlaceCenter } from '@/shared/utils/geo';

const BIO_MAX = 500;
const MAX_SERVICES = 8;
const RADIUS_OPTIONS_KM = [25, 50, 100, 200, 500];
const CROPS: CropType[] = [
  'Soybean',
  'Corn',
  'Wheat',
  'Sunflower',
  'Barley',
  'Sorghum',
  'Peanut',
  'Other',
];

const clean = (value: unknown, max: number) =>
  typeof value === 'string' ? value.trim().slice(0, max) : '';

/**
 * Guarda lo que se edita desde "Editar perfil" (`PUT /api/v1/professionals/me`). El endpoint pide el perfil completo:
 * se lee el actual y se reemplazan solo presentación, servicios, cultivos y zona. Una Server Action es un endpoint
 * público: la entrada se acota contra los catálogos antes de mandarla.
 */
export async function updateProfessionalProfileAction(
  input: EditProfessionalProfileInput
): Promise<UpdateProfessionalProfileResult> {
  const bio = clean(input?.bio, BIO_MAX + 1);
  if (bio.length > BIO_MAX)
    return { status: 'invalid', message: `La presentación tiene hasta ${BIO_MAX} caracteres.` };

  const province = clean(input?.province, 100);
  const city = clean(input?.city, 100);
  if (!province || !city) return { status: 'invalid', message: 'Elegí tu provincia y tu ciudad.' };

  const services = (Array.isArray(input?.services) ? input.services : [])
    .filter((id): id is string => typeof id === 'string' && id in NEED_TOPIC_LABELS)
    .slice(0, MAX_SERVICES);
  const crops = (Array.isArray(input?.crops) ? input.crops : []).filter((crop) =>
    CROPS.includes(crop)
  );
  const coveredProvinces = (
    Array.isArray(input?.coveredProvinces) ? input.coveredProvinces : []
  ).filter((name): name is string => (AR_PROVINCES as readonly string[]).includes(name));

  const token = await getBackendToken();
  if (!token) return { status: 'unauthorized' };

  try {
    const meRes = await fetch(`${API_ORIGIN}/api/v1/professionals/me`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (meRes.status === 401 || meRes.status === 403) return { status: 'unauthorized' };
    if (!meRes.ok) return { status: 'unavailable' };
    const own = (await meRes.json()) as OwnProfessionalProfile;

    // El agrónomo mide su zona en km desde su ciudad; el resto elige todo el país o provincias.
    const byRadius = own.role === 'Agronomist';
    const scope = byRadius
      ? 'Radius'
      : input?.coverageScope === 'Provinces'
        ? 'Provinces'
        : 'Nationwide';
    if (scope === 'Provinces' && coveredProvinces.length === 0)
      return { status: 'invalid', message: 'Elegí al menos una provincia.' };

    let coverageAreaCoordinates: { latitude: number; longitude: number }[] | undefined;
    if (byRadius) {
      const radius = Number(input?.coverageRadiusKm);
      if (!RADIUS_OPTIONS_KM.includes(radius))
        return { status: 'invalid', message: 'Elegí un radio de cobertura.' };
      const center = await findPlaceCenter(
        clean(input?.countryCode, 2),
        clean(input?.provinceCode, 10),
        city
      );
      if (!center)
        return { status: 'invalid', message: 'No encontramos tu ciudad. Elegila de la lista.' };
      coverageAreaCoordinates = buildCoveragePolygon(center.latitude, center.longitude, radius);
    }

    const res = await fetch(`${API_ORIGIN}/api/v1/professionals/me`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        firstName: own.firstName,
        lastName: own.lastName,
        documentNumber: own.documentNumber,
        phoneNumber: own.phoneNumber,
        licenseNumber: own.licenseNumber,
        role: own.role,
        specialty: own.specialty,
        yearsExperience: own.yearsExperience,
        maxCapacity: own.maxCapacity,
        coverageAreaCoordinates,
        coverageScope: scope,
        coveredProvinces: scope === 'Provinces' ? coveredProvinces : undefined,
        country: clean(input?.country, 100) || own.country,
        province,
        city,
        bio,
        services,
        crops,
      }),
    });

    if (res.ok) return { status: 'ok' };
    if (res.status === 401 || res.status === 403) return { status: 'unauthorized' };
    if (res.status === 400) {
      const problem = (await res.json().catch(() => null)) as { detail?: string } | null;
      return {
        status: 'invalid',
        message: problem?.detail ?? 'Revisá los datos e intentá de nuevo.',
      };
    }
    return { status: 'unavailable' };
  } catch {
    return { status: 'unavailable' };
  }
}

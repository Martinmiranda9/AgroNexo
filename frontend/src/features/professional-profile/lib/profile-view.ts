import type { Coordinate } from '@/core/models/identity.model';
import type { CropType, PublicProfessionalProfile } from '@/core/models/professional.model';
import { remoteCoverageLabel } from '@/shared/constants/coverage';
import { cropLabel, topicLabel } from '@/shared/constants/need-labels';
import { professionalRoleLabel } from '@/shared/constants/roles';
import type { ProfileCoverTone } from '@/ui/components/ProfileCover';

/** Tope de la frase de presentación: entra en una línea de la card del perfil. */
export const HEADLINE_MAX_LENGTH = 60;

/** Radios que ofrece el registro: el polígono se aproxima al más cercano. */
const RADIUS_OPTIONS_KM = [25, 50, 100, 200, 500];
const EARTH_RADIUS_KM = 6371;

/** Profesiones que ejercen con matrícula; el inversionista no la tiene. */
const LICENSED_ROLES = new Set(['Agronomist', 'Accountant', 'Lawyer']);

const COVER_TONE: Record<string, ProfileCoverTone> = {
  Agronomist: 'agronomist',
  Accountant: 'accountant',
  Lawyer: 'lawyer',
  Investor: 'investor',
};

export const fullName = (p: Pick<PublicProfessionalProfile, 'firstName' | 'lastName'>): string =>
  `${p.firstName} ${p.lastName}`.trim();

export const initialsOf = (p: Pick<PublicProfessionalProfile, 'firstName' | 'lastName'>): string =>
  `${p.firstName[0] ?? ''}${p.lastName[0] ?? ''}`.toUpperCase();

export const coverToneOf = (role: string): ProfileCoverTone => COVER_TONE[role] ?? 'neutral';

export const requiresLicense = (role: string): boolean => LICENSED_ROLES.has(role);

/** Lugar desde el que trabaja: "Pergamino, Buenos Aires", o lo que haya. */
export function basePlace(p: Pick<PublicProfessionalProfile, 'city' | 'province'>): string | null {
  return [p.city, p.province].filter(Boolean).join(', ') || null;
}

/**
 * Frase de presentación armada sola, de hasta {@link HEADLINE_MAX_LENGTH} caracteres:
 * "Ingeniero agrónomo en Pergamino · Cultivos extensivos". Si no entra, se cae el servicio.
 */
export function headlineOf(p: PublicProfessionalProfile): string {
  const role = professionalRoleLabel(p.role);
  const place = p.city ?? p.province;
  const base = place ? `${role} en ${place}` : role;
  const focus = p.services.map(topicLabel).find(Boolean) ?? (p.specialty.trim() || null);

  const withFocus = focus ? `${base} · ${focus}` : base;
  return withFocus.length <= HEADLINE_MAX_LENGTH ? withFocus : base;
}

/** "oct 2026": mes y año de alta. */
export function memberSinceLabel(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('es-AR', { month: 'short', year: 'numeric' })
    .format(date)
    .replace('.', '');
}

function distanceKm(a: Coordinate, b: Coordinate): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

/** Radio del polígono de cobertura (un círculo de 12 vértices), redondeado a las opciones del registro. */
export function coverageRadiusKm(coordinates: Coordinate[]): number | null {
  const ring = coordinates.slice(0, -1);
  if (ring.length < 3) return null;

  const center = {
    latitude: ring.reduce((sum, c) => sum + c.latitude, 0) / ring.length,
    longitude: ring.reduce((sum, c) => sum + c.longitude, 0) / ring.length,
  };
  const radius = ring.reduce((sum, c) => sum + distanceKm(center, c), 0) / ring.length;
  return RADIUS_OPTIONS_KM.reduce((best, km) =>
    Math.abs(km - radius) < Math.abs(best - radius) ? km : best
  );
}

/** Hasta dónde trabaja, en una línea: "Hasta 100 km a la redonda", "Atiende en Córdoba y Santa Fe", "Todo el país". */
export function coverageLabel(p: PublicProfessionalProfile): string | null {
  if (p.coverageScope === 'Nationwide') return 'Trabaja en todo el país';
  if (p.coverageScope === 'Provinces') {
    const provinces = remoteCoverageLabel('Provinces', p.coveredProvinces);
    return provinces ? `Atiende en ${provinces}` : null;
  }
  const km = coverageRadiusKm(p.coverageAreaCoordinates);
  return km ? `Hasta ${km} km a la redonda` : null;
}

/** Etiquetas de los servicios conocidos; los ids que no están en el catálogo se omiten. */
export const serviceLabels = (services: string[]): string[] =>
  services.map(topicLabel).filter((label): label is string => label !== null);

/** El backend manda `Soybean`; el catálogo usa `soybean`. "Otro" no tiene etiqueta y se omite. */
export const cropLabels = (crops: CropType[]): string[] =>
  crops
    .map((crop) => cropLabel(crop.charAt(0).toLowerCase() + crop.slice(1)))
    .filter((label): label is string => label !== null);

import type { CoverageScope } from '@/shared/constants/coverage';
import type { Coordinate, ProfessionalRole } from './identity.model';

/** Cultivo tal como lo serializa el backend (`CropType`). */
export type CropType =
  'Soybean' | 'Corn' | 'Wheat' | 'Sunflower' | 'Barley' | 'Sorghum' | 'Peanut' | 'Other';

/**
 * Perfil público de un profesional (`GET /api/v1/professionals/{publicId}`). Sin contacto, documento ni número de
 * matrícula: el contacto llega recién con un match aceptado.
 */
export interface PublicProfessionalProfile {
  publicId: number;
  firstName: string;
  lastName: string;
  role: ProfessionalRole;
  /** Especialidad que escribió en el registro (texto libre). */
  specialty: string;
  bio: string | null;
  /** Ids del catálogo de temas (`NEED_TOPIC_LABELS`). */
  services: string[];
  crops: CropType[];
  coverageScope: CoverageScope;
  coveredProvinces: string[];
  country: string | null;
  province: string | null;
  city: string | null;
  yearsExperience: number;
  isVerified: boolean;
  /** Fecha ISO de alta en AgroNexo. */
  memberSince: string;
  /** Campos distintos en los que trabajó, incluidos los que dejó. */
  farmsWorkedCount: number;
  /** Polígono de cobertura cuando la zona es un radio; vacío para los remotos. */
  coverageAreaCoordinates: Coordinate[];
  /** Quien mira es el mismo profesional. */
  isOwner: boolean;
}

export type GetProfessionalProfileResult =
  | { status: 'ok'; profile: PublicProfessionalProfile }
  | { status: 'not-found' }
  | { status: 'unauthorized' }
  | { status: 'unavailable' };

/** Perfil propio del profesional (`GET /api/v1/professionals/me`): los datos que el `PUT` necesita completos. */
export interface OwnProfessionalProfile {
  publicId: number;
  firstName: string;
  lastName: string;
  documentNumber: string;
  phoneNumber: string;
  licenseNumber: string | null;
  role: ProfessionalRole;
  specialty: string;
  yearsExperience: number;
  maxCapacity: number;
  bio: string | null;
  services: string[];
  crops: CropType[];
  coverageScope: CoverageScope;
  coveredProvinces: string[];
  country: string | null;
  province: string | null;
  city: string | null;
  coverageAreaCoordinates: Coordinate[];
}

/** Lo que se edita desde "Editar perfil": presentación, servicios, cultivos y zona. */
export interface EditProfessionalProfileInput {
  bio: string;
  services: string[];
  crops: CropType[];
  country: string;
  countryCode: string;
  province: string;
  provinceCode: string;
  city: string;
  coverageScope: CoverageScope;
  coveredProvinces: string[];
  /** Solo con `coverageScope` = Radius (el agrónomo). */
  coverageRadiusKm: number;
}

/** Perfil propio listo para el formulario, con los códigos de los selects de ubicación ya resueltos. */
export type GetOwnProfessionalProfileResult =
  | { status: 'ok'; profile: OwnProfessionalProfile; countryCode: string; provinceCode: string }
  | { status: 'unauthorized' }
  | { status: 'unavailable' };

export type UpdateProfessionalProfileResult =
  | { status: 'ok' }
  | { status: 'invalid'; message: string }
  | { status: 'unauthorized' }
  | { status: 'unavailable' };

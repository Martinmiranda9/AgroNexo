import { USER_TYPE } from '@/core/models/identity.model';
import type {
  HectaresRange,
  ProducerType,
  RegisterUserRequest,
  SearchableRole,
} from '@/core/models/identity.model';
import type { CoverageScope } from '@/shared/constants/coverage';
import { buildCoveragePolygon, findPlaceCenter } from '@/shared/utils/geo';
import { coversByRadius, PROFESSIONAL_ROLE } from '../config/flows';
import type { FormValues, RegistrationKind } from '../config/types';
import { normalizePhone } from './validation';
import { parseMulti } from './values';

const clean = (value?: string) => value?.trim() || undefined;

/** Convierte los valores del formulario en el body de POST /api/v1/identity/register. */
export async function buildRegisterRequest(
  kind: RegistrationKind,
  v: FormValues
): Promise<RegisterUserRequest> {
  const base = {
    firstName: v.firstName.trim(),
    lastName: v.lastName.trim(),
    documentNumber: clean(v.documentNumber),
    // El WhatsApp ya no se pide en el registro: va vacío hasta que el usuario lo carga en su perfil.
    phoneNumber: v.phoneNumber ? normalizePhone(v.phoneNumber) : undefined,
    email: clean(v.email),
    // El productor los usa como ubicación; el profesional, como el lugar desde el que trabaja (perfil público).
    country: clean(v.country),
    province: clean(v.province),
    city: clean(v.city),
  };

  if (kind === 'producer') {
    return {
      ...base,
      userType: USER_TYPE.Producer,
      producerType: clean(v.producerType) as ProducerType | undefined,
      hectaresRange: clean(v.hectaresRange) as HectaresRange | undefined,
      lookingFor: parseMulti(v.lookingFor) as SearchableRole[],
    };
  }

  const professional = {
    ...base,
    userType: USER_TYPE.Professional,
    role: PROFESSIONAL_ROLE[kind],
    specialty: clean(v.specialty),
    licenseNumber: clean(v.licenseNumber),
    yearsExperience: Number(v.yearsExperience),
    maxCapacity: Number(v.maxCapacity),
  };

  // Los remotos no tienen polígono: atienden todo el país o las provincias que marcaron.
  if (!coversByRadius(kind)) {
    const coverageScope: CoverageScope =
      v.coverageScope === 'Provinces' ? 'Provinces' : 'Nationwide';
    return {
      ...professional,
      coverageScope,
      coveredProvinces: coverageScope === 'Provinces' ? parseMulti(v.coveredProvinces) : undefined,
    };
  }

  // El radio se mide desde la ciudad elegida; sin ciudad (o si el dato no trae coordenadas), desde el centro de la provincia.
  const center = await findPlaceCenter(v.countryCode, v.provinceCode, v.city);

  return {
    ...professional,
    coverageScope: 'Radius',
    coverageAreaCoordinates: center
      ? buildCoveragePolygon(center.latitude, center.longitude, Number(v.coverageRadius))
      : undefined,
  };
}

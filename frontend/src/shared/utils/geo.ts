/** Punto en WGS84, con los mismos nombres que la API (`Coordinate` de core/models). */
interface GeoPoint {
  latitude: number;
  longitude: number;
}

const KM_PER_DEGREE = 111.32;
const VERTICES = 12;

/** Aproxima un círculo de `radiusKm` alrededor de un punto con un polígono de 12 vértices. */
export function buildCoveragePolygon(
  latitude: number,
  longitude: number,
  radiusKm: number
): GeoPoint[] {
  const latOffset = radiusKm / KM_PER_DEGREE;
  const lngOffset = radiusKm / (KM_PER_DEGREE * Math.cos((latitude * Math.PI) / 180));

  return Array.from({ length: VERTICES }, (_, i) => {
    const angle = (2 * Math.PI * i) / VERTICES;
    return {
      latitude: Number((latitude + latOffset * Math.sin(angle)).toFixed(6)),
      longitude: Number((longitude + lngOffset * Math.cos(angle)).toFixed(6)),
    };
  });
}

/**
 * Centro desde el que se mide la cobertura: la ciudad elegida o, si no está (o el dato no trae coordenadas), el centro
 * de la provincia. `country-state-city` pesa ~8MB: se carga recién acá.
 */
export async function findPlaceCenter(
  countryCode: string,
  provinceCode: string,
  city?: string
): Promise<GeoPoint | undefined> {
  if (!provinceCode) return undefined;
  const { City, State } = await import('country-state-city');
  const state = State.getStateByCodeAndCountry(provinceCode, countryCode);
  const match = city
    ? City.getCitiesOfState(countryCode, provinceCode).find((c) => c.name === city)
    : undefined;
  const center =
    match?.latitude && match.longitude
      ? match
      : state?.latitude && state.longitude
        ? state
        : undefined;
  return center
    ? { latitude: Number(center.latitude), longitude: Number(center.longitude) }
    : undefined;
}

/**
 * Códigos ISO de país y provincia por sus nombres ("Argentina", "Córdoba" → "AR", "X"), para precargar los selects
 * de ubicación. Sin país guardado, Argentina.
 */
export async function findLocationCodes(
  country: string | null,
  province: string | null
): Promise<{ countryCode: string; provinceCode: string }> {
  const { Country, State } = await import('country-state-city');
  const countryCode = Country.getAllCountries().find((c) => c.name === country)?.isoCode ?? 'AR';
  const provinceCode = province
    ? (State.getStatesOfCountry(countryCode).find((s) => s.name === province)?.isoCode ?? '')
    : '';
  return { countryCode, provinceCode };
}

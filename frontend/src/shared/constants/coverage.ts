/** Cómo define el profesional su zona de trabajo (`CoverageScope` del backend). */
export type CoverageScope = 'Radius' | 'Provinces' | 'Nationwide';

/** Las 24 jurisdicciones de Argentina, con los mismos nombres que usa `country-state-city` en el registro. */
export const AR_PROVINCES = [
  'Buenos Aires',
  'Catamarca',
  'Chaco',
  'Chubut',
  'Ciudad Autónoma de Buenos Aires',
  'Córdoba',
  'Corrientes',
  'Entre Ríos',
  'Formosa',
  'Jujuy',
  'La Pampa',
  'La Rioja',
  'Mendoza',
  'Misiones',
  'Neuquén',
  'Río Negro',
  'Salta',
  'San Juan',
  'San Luis',
  'Santa Cruz',
  'Santa Fe',
  'Santiago del Estero',
  'Tierra del Fuego',
  'Tucumán',
] as const;

/** Zona de un profesional remoto en una línea: "Todo el país" o "Córdoba y Santa Fe". */
export function remoteCoverageLabel(
  scope: CoverageScope,
  provinces: readonly string[]
): string | undefined {
  if (scope === 'Nationwide') return 'Todo el país';
  if (scope !== 'Provinces' || provinces.length === 0) return undefined;
  if (provinces.length === 1) return provinces[0];
  return `${provinces.slice(0, -1).join(', ')} y ${provinces[provinces.length - 1]}`;
}

/** Rutas de la app como constantes (plan de frontend: nunca strings sueltos). */
export const ROUTES = {
  login: '/login',
  onboarding: '/onboarding',
  dashboard: '/dashboard',
  matchDiscovery: '/match-discovery',
  matches: '/matches',
  farms: '/farms',
  portfolio: '/portfolio',
} as const;

/** Lista de campos con el panel de alta ya abierto (el "+" de "Mis campos" en el sidebar). */
export const NEW_FARM_ROUTE = `${ROUTES.farms}?nuevo=1`;

/** Tablero de un campo. */
export const farmRoute = (farmId: string): string => `${ROUTES.farms}/${farmId}`;

/** Solapas del espacio de un campo: el Resumen es `/farms/[id]` y las demás cuelgan de ahí. */
export type FarmSection =
  'summary' | 'workOrders' | 'lots' | 'plan' | 'harvest' | 'team' | 'taxData' | 'taxDocuments';

const FARM_SECTION_PATH: Record<FarmSection, string> = {
  summary: '',
  workOrders: '/work-orders',
  lots: '/lots',
  plan: '/plan',
  harvest: '/harvest',
  team: '/team',
  taxData: '/tax-data',
  taxDocuments: '/tax-documents',
};

/** Una solapa del campo; con campaña, la mantiene elegida al cambiar de solapa. */
export const farmSectionRoute = (
  farmId: string,
  section: FarmSection,
  campaignId?: string | null
): string =>
  `${farmRoute(farmId)}${FARM_SECTION_PATH[section]}${
    campaignId ? `?campaign=${encodeURIComponent(campaignId)}` : ''
  }`;

/** Link de solo lectura de una orden para el contratista, sin cuenta. */
export const publicWorkOrderRoute = (token: string): string => `/o/${encodeURIComponent(token)}`;

/** PDF de una orden ("Descargar orden"), servido por el route handler con el token de la sesión. */
export const workOrderPdfRoute = (farmId: string, orderId: string): string =>
  `/api/farms/${farmId}/work-orders/${orderId}/pdf`;

/** Perfil público de un profesional. */
export const professionalRoute = (publicId: number): string => `/professionals/${publicId}`;

/** Subida de un documento del mes (route handler de Next que lo reenvía al backend). */
export const taxDocumentsUploadApiRoute = (farmId: string, taxEntityId: string): string =>
  `/api/farms/${farmId}/tax-entities/${taxEntityId}/documents`;

/** Descarga del archivo de un documento del mes. */
export const taxDocumentFileApiRoute = (
  farmId: string,
  taxEntityId: string,
  documentId: string
): string => `${taxDocumentsUploadApiRoute(farmId, taxEntityId)}/${documentId}/file`;

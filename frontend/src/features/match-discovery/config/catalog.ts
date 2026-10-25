import type { ProfessionalRole, SearchableRole } from '@/core/models/identity.model';
import { NEED_TOPIC_LABELS, NEED_TOPIC_ROLE, type CropId } from '@/shared/constants/need-labels';
import {
  PROFESSIONAL_ROLE_FILTER_LABEL,
  PROFESSIONAL_ROLE_LABEL,
  professionalRoleLabel,
} from '@/shared/constants/roles';

export const ROLE_LABEL: Record<SearchableRole, string> = PROFESSIONAL_ROLE_LABEL;

/** Nombre de la profesión para mostrar; `Other` (sin catálogo) queda como "Profesional". */
export const roleLabel = (role: ProfessionalRole): string => professionalRoleLabel(role);

/** Plural corto para el filtro de profesión. */
export const ROLE_FILTER_LABEL: Record<SearchableRole, string> = PROFESSIONAL_ROLE_FILTER_LABEL;

export const SEARCHABLE_ROLES = Object.keys(ROLE_LABEL) as SearchableRole[];

/**
 * Regla de negocio de agent.md: la especialidad que exige presencia física filtra por zona de cobertura.
 * Un agrónomo tiene que poder llegar al campo; contador, abogado e inversionista trabajan a distancia.
 */
export const ROLE_REQUIRES_PRESENCE: Record<SearchableRole, boolean> = {
  Agronomist: true,
  Accountant: false,
  Lawyer: false,
  Investor: false,
};

/** Palabras con las que el productor nombra a cada profesional. */
export const ROLE_WORDS: Record<SearchableRole, string[]> = {
  Agronomist: ['agronom', 'ingeniero agr', 'ing agr', 'asesor tecnico'],
  Accountant: ['contador', 'contadora', 'contable'],
  Lawyer: ['abogad', 'legal', 'escribano', 'escribana'],
  Investor: ['inversor', 'inversion', 'financista', 'socio capitalista'],
};

export interface NeedTopic {
  id: string;
  label: string;
  role: SearchableRole;
  /** Prefijos de palabra (sin tildes) que delatan el tema en lo que escribe el productor o en la especialidad. */
  keywords: string[];
}

export const NEED_TOPICS: NeedTopic[] = [
  {
    id: 'extensive-crops',
    label: NEED_TOPIC_LABELS['extensive-crops'],
    role: NEED_TOPIC_ROLE['extensive-crops'],
    keywords: [
      'soja',
      'maiz',
      'trigo',
      'girasol',
      'siembra',
      'fertiliz',
      'maleza',
      'rinde',
      'rotacion',
      'la fina',
      'la gruesa',
      'campana agricola',
    ],
  },
  {
    id: 'precision-ag',
    label: NEED_TOPIC_LABELS['precision-ag'],
    role: NEED_TOPIC_ROLE['precision-ag'],
    keywords: [
      'precision',
      'ambientes',
      'ambientacion',
      'dosis variable',
      'satelital',
      'mapa de rinde',
    ],
  },
  {
    id: 'pastures',
    label: NEED_TOPIC_LABELS['pastures'],
    role: NEED_TOPIC_ROLE['pastures'],
    keywords: ['pastura', 'forraj', 'verdeo', 'alfalfa', 'cria', 'rodeo'],
  },
  {
    id: 'farm-taxes',
    label: NEED_TOPIC_LABELS['farm-taxes'],
    role: NEED_TOPIC_ROLE['farm-taxes'],
    keywords: ['impuest', 'iva', 'ganancias', 'arca', 'afip', 'retenc', 'monotribut'],
  },
  {
    id: 'grain-settlement',
    label: NEED_TOPIC_LABELS['grain-settlement'],
    role: NEED_TOPIC_ROLE['grain-settlement'],
    keywords: ['liquidac', 'granos', 'lpg', 'cooperativa'],
  },
  {
    id: 'farm-credit',
    label: NEED_TOPIC_LABELS['farm-credit'],
    role: NEED_TOPIC_ROLE['farm-credit'],
    keywords: ['credito', 'prestamo', 'banco', 'garantia', 'carpeta'],
  },
  {
    id: 'farm-leases',
    label: NEED_TOPIC_LABELS['farm-leases'],
    role: NEED_TOPIC_ROLE['farm-leases'],
    keywords: ['arrend', 'alquil', 'aparceria', 'contrato'],
  },
  {
    id: 'succession',
    label: NEED_TOPIC_LABELS['succession'],
    role: NEED_TOPIC_ROLE['succession'],
    keywords: ['sucesi', 'herenc', 'heredero'],
  },
  {
    id: 'campaign-financing',
    label: NEED_TOPIC_LABELS['campaign-financing'],
    role: NEED_TOPIC_ROLE['campaign-financing'],
    keywords: ['financi', 'capital', 'invertir', 'inversion', 'fondos', 'socio'],
  },
];

export interface NeedCrop {
  id: CropId;
  /** Palabras completas (sin tildes) con las que el productor nombra el cultivo; se comparan como palabra entera. */
  words: string[];
}

export const NEED_CROPS: NeedCrop[] = [
  { id: 'soybean', words: ['soja', 'sojas'] },
  { id: 'corn', words: ['maiz', 'maices'] },
  { id: 'wheat', words: ['trigo', 'trigos'] },
  { id: 'sunflower', words: ['girasol', 'girasoles'] },
  { id: 'barley', words: ['cebada', 'cebadas'] },
  { id: 'sorghum', words: ['sorgo', 'sorgos'] },
  { id: 'peanut', words: ['mani', 'manises'] },
];

export type Activity = 'Agricultura' | 'Ganadería' | 'Mixto' | 'Tambo';

export const ACTIVITY_WORDS: Record<Exclude<Activity, 'Mixto'>, string[]> = {
  Tambo: ['tambo', 'leche'],
  Ganadería: ['ganad', 'rodeo', 'vacas', 'novill', 'hacienda', 'invernada', 'cria'],
  Agricultura: ['soja', 'maiz', 'trigo', 'agricul', 'siembra', 'cosecha', 'girasol'],
};

export type Urgency = 'Esta semana' | 'Este mes';

export const URGENCY_WORDS: Record<Urgency, string[]> = {
  'Esta semana': ['urgente', 'esta semana', 'cuanto antes', 'ya mismo', 'manana'],
  'Este mes': ['este mes', 'proximas semanas', 'antes de la siembra'],
};

export interface ExampleNeed {
  short: string;
  full: string;
  /** Profesión a la que apunta el ejemplo: elige el ícono del tag. */
  role: SearchableRole;
}

export const EXAMPLE_NEEDS: ExampleNeed[] = [
  {
    short: 'Contador para retenciones de granos',
    full: 'Necesito un contador que entienda de retenciones y liquidación de granos. Tengo 350 ha de soja.',
    role: 'Accountant',
  },
  {
    short: 'Agrónomo para la fina, por ambientes',
    full: 'Busco agrónomo para planificar la fina y ajustar la fertilización por ambientes, este mes.',
    role: 'Agronomist',
  },
  {
    short: 'Revisar un contrato de arrendamiento',
    full: 'Quiero revisar un contrato de arrendamiento antes de renovarlo.',
    role: 'Lawyer',
  },
  {
    short: 'Financiar la campaña',
    full: 'Busco un inversionista que me ayude a financiar la campaña de trigo, 600 ha.',
    role: 'Investor',
  },
];

/** Profesión del tema que más aparece entre los ids dados ("retenciones" → contador); `null` si no hay temas. */
export function roleFromTopics(topicIds: string[]): SearchableRole | null {
  const votes = new Map<SearchableRole, number>();
  for (const topic of NEED_TOPICS.filter((t) => topicIds.includes(t.id))) {
    votes.set(topic.role, (votes.get(topic.role) ?? 0) + 1);
  }
  return [...votes.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}

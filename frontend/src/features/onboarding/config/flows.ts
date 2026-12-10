// Ojo: nada de `react-phone-number-input` acá. Este archivo lo importan Server Components (onboarding/welcome
// page) y esa librería extiende React.Component: con el React de servidor revienta ("Super expression…") y da 500.
import type {
  FieldDef,
  FormValues,
  PreviewData,
  RegistrationFlow,
  RegistrationKind,
  StepDef,
} from './types';

const DEFAULT_LOCATION: FormValues = {
  country: 'Argentina',
  countryCode: 'AR',
  province: '',
  provinceCode: '',
  city: '',
};

export const PROFESSIONAL_ROLE: Record<
  Exclude<RegistrationKind, 'producer'>,
  'Agronomist' | 'Accountant' | 'Lawyer' | 'Investor'
> = {
  agronomist: 'Agronomist',
  accountant: 'Accountant',
  lawyer: 'Lawyer',
  investor: 'Investor',
};

/**
 * Lo único personal que el registro todavía pide: con quién estamos hablando. Quien entra con Google los trae
 * cargados y solo los repasa. Documento, WhatsApp, actividad, superficie, matrícula y especialidad se piden
 * cuando hacen falta, desde el perfil (`PUT /producers/me`, `PUT /professionals/me`).
 */
const identityFields: FieldDef[] = [
  {
    kind: 'text',
    name: 'firstName',
    label: 'Nombre',
    placeholder: 'Ej: Martín',
    required: true,
    maxLength: 100,
    autoComplete: 'given-name',
  },
  {
    kind: 'text',
    name: 'lastName',
    label: 'Apellido',
    placeholder: 'Ej: Miranda',
    required: true,
    maxLength: 100,
    autoComplete: 'family-name',
  },
];

/** Ubicación: la provincia es obligatoria porque el match la necesita; la ciudad afina y puede esperar. */
const locationField: FieldDef = {
  kind: 'location',
  levels: ['country', 'province', 'city'],
  required: true,
};

const fullName = (v: FormValues) =>
  [v.firstName, v.lastName].filter(Boolean).join(' ') || undefined;
const place = (v: FormValues) => [v.city, v.province].filter(Boolean).join(', ') || undefined;

// ─── Productor ────────────────────────────────────────────────────────────────

const producerSteps: StepDef[] = [
  {
    id: 'location',
    title: '¿Dónde está tu campo?',
    subtitle: 'Con esto ya podés entrar. El resto te lo pedimos cuando haga falta.',
    aside:
      'Usamos tu provincia para mostrarte primero a los profesionales que trabajan cerca tuyo.',
    fields: [...identityFields, locationField],
  },
];

const producerPreview = (v: FormValues): PreviewData => ({
  name: fullName(v),
  badge: 'Productor',
  rows: [{ icon: 'map', text: place(v) }],
});

// ─── Profesionales ────────────────────────────────────────────────────────────

interface ProfessionalCopy {
  roleLabel: string;
  /** El agrónomo mide su zona en km desde su ciudad; el resto trabaja a distancia. */
  coverageRequired: boolean;
}

const PROFESSIONAL_COPY: Record<Exclude<RegistrationKind, 'producer'>, ProfessionalCopy> = {
  agronomist: { roleLabel: 'Agrónomo', coverageRequired: true },
  accountant: { roleLabel: 'Contador', coverageRequired: false },
  lawyer: { roleLabel: 'Abogado', coverageRequired: false },
  investor: { roleLabel: 'Inversionista', coverageRequired: false },
};

/** El agrónomo mide su zona en km desde su ciudad; el resto trabaja a distancia (todo el país o provincias). */
export const coversByRadius = (kind: Exclude<RegistrationKind, 'producer'>): boolean =>
  PROFESSIONAL_COPY[kind].coverageRequired;

function professionalFlow(kind: Exclude<RegistrationKind, 'producer'>): RegistrationFlow {
  const { roleLabel, coverageRequired } = PROFESSIONAL_COPY[kind];

  return {
    kind,
    roleLabel,
    submitLabel: 'Crear cuenta',
    // La zona arranca con el valor habitual de cada rol (radio de 100 km o todo el país) y se ajusta
    // después en "Editar perfil": no es una decisión que valga la pena pedir antes de entrar.
    initialValues: {
      ...DEFAULT_LOCATION,
      coverageRadius: '100',
      coverageScope: coverageRequired ? 'Radius' : 'Nationwide',
      yearsExperience: '0',
      maxCapacity: '3',
    },
    steps: [
      {
        id: 'coverage',
        title: '¿Desde dónde trabajás?',
        subtitle:
          'Con esto ya podés entrar. Tu matrícula y tu especialidad van antes de tu primera solicitud.',
        aside: 'Los productores de tu provincia te ven primero.',
        fields: [...identityFields, locationField],
      },
    ],
    preview: (v) => ({
      name: fullName(v),
      badge: roleLabel,
      rows: [{ icon: 'compass', text: place(v) }],
    }),
  };
}

// ─── Registro público ─────────────────────────────────────────────────────────

const producerFlow: RegistrationFlow = {
  kind: 'producer',
  roleLabel: 'Productor',
  submitLabel: 'Crear cuenta',
  initialValues: { ...DEFAULT_LOCATION },
  steps: producerSteps,
  preview: producerPreview,
};

export const REGISTRATION_FLOWS: Record<RegistrationKind, RegistrationFlow> = {
  producer: producerFlow,
  agronomist: professionalFlow('agronomist'),
  accountant: professionalFlow('accountant'),
  lawyer: professionalFlow('lawyer'),
  investor: professionalFlow('investor'),
};

/** Devuelve el tipo pedido por URL o `undefined` si no es válido (el usuario lo elige en el primer paso). */
export function resolveRegistrationKind(value?: string | null): RegistrationKind | undefined {
  return value && value in REGISTRATION_FLOWS ? (value as RegistrationKind) : undefined;
}

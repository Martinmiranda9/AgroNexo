'use client';

import { useId, useState } from 'react';
import dynamic from 'next/dynamic';
import { MdOutlineAutoAwesome, MdOutlineErrorOutline } from 'react-icons/md';
import { updateProfessionalProfileAction } from '@/core/actions/update-professional-profile.action';
import type { CropType, OwnProfessionalProfile } from '@/core/models/professional.model';
import { AR_PROVINCES, type CoverageScope } from '@/shared/constants/coverage';
import { CROP_LABELS, NEED_TOPIC_LABELS, topicsOfRole } from '@/shared/constants/need-labels';
import { Alert, AlertDescription } from '@/ui/components/Alert';
import { Button } from '@/ui/components/Button';
import ChoiceGroup from '@/ui/components/ChoiceGroup';
import { DrawerClose, DrawerFooter } from '@/ui/components/Drawer';
import { Field, FieldDescription, FieldLabel } from '@/ui/components/Field';
import { NativeSelect, NativeSelectOption } from '@/ui/components/NativeSelect';
import { Textarea } from '@/ui/components/Textarea';
import { ABOUT_MAX_LENGTH } from '../lib/profile-draft';
import { coverageRadiusKm } from '../lib/profile-view';
import { composeProfileDraftAction } from '../server/compose-profile-draft.action';

// country-state-city pesa bastante: los selects de ubicación se cargan recién al abrir el formulario.
const LocationFields = dynamic(() => import('@/ui/components/LocationFields'), {
  ssr: false,
  loading: () => (
    <div className="flex flex-col gap-4" aria-hidden>
      {[0, 1, 2].map((i) => (
        <div key={i} className="bg-pine/5 h-[74px] animate-pulse rounded-lg" />
      ))}
    </div>
  ),
});

const BIO_MAX_LENGTH = 500;
const ABOUT_MIN_LENGTH = 20;
const DEFAULT_RADIUS_KM = 100;
const RADIUS_OPTIONS = [25, 50, 100, 200, 500];
const REMOTE_SCOPES = [
  {
    value: 'Nationwide',
    label: 'Todo el país',
    description: 'Atendés productores de cualquier provincia.',
  },
  {
    value: 'Provinces',
    label: 'Provincias que atiendo',
    description: 'Elegí una o más provincias.',
  },
];
const PROVINCE_OPTIONS = AR_PROVINCES.map((name) => ({ value: name, label: name }));
const CROP_OPTIONS = Object.entries(CROP_LABELS).map(([id, label]) => ({
  value: (id.charAt(0).toUpperCase() + id.slice(1)) as CropType,
  label,
}));

type AiState =
  { status: 'idle' } | { status: 'working' } | { status: 'done' } | { status: 'failed' };

interface EditProfileFormProps {
  profile: OwnProfessionalProfile;
  countryCode: string;
  provinceCode: string;
  onSaved: () => void;
}

/**
 * Formulario de "Editar perfil": lo que el profesional cuenta de su trabajo (la IA arma la presentación y sugiere
 * servicios y cultivos), la presentación, servicios, cultivos y la zona. Guarda todo junto.
 */
export default function EditProfileForm({
  profile,
  countryCode,
  provinceCode,
  onSaved,
}: EditProfileFormProps) {
  const aboutId = useId();
  const bioId = useId();
  const radiusId = useId();
  const byRadius = profile.role === 'Agronomist';
  const serviceOptions = topicsOfRole(profile.role).map((id) => ({
    value: id,
    label: NEED_TOPIC_LABELS[id],
  }));

  const [about, setAbout] = useState('');
  const [ai, setAi] = useState<AiState>({ status: 'idle' });
  const [bio, setBio] = useState(profile.bio ?? '');
  const [services, setServices] = useState<string[]>(profile.services);
  const [crops, setCrops] = useState<string[]>(profile.crops.filter((crop) => crop !== 'Other'));
  const [location, setLocation] = useState<Record<string, string>>({
    country: profile.country ?? 'Argentina',
    countryCode,
    province: profile.province ?? '',
    provinceCode,
    city: profile.city ?? '',
  });
  const [scope, setScope] = useState<CoverageScope>(
    profile.coverageScope === 'Provinces' ? 'Provinces' : 'Nationwide'
  );
  const [provinces, setProvinces] = useState<string[]>(profile.coveredProvinces);
  const [radius, setRadius] = useState(
    String(coverageRadiusKm(profile.coverageAreaCoordinates) ?? DEFAULT_RADIUS_KM)
  );
  const [errors, setErrors] = useState<{ province?: string; city?: string; provinces?: string }>(
    {}
  );
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const composeWithAi = async () => {
    setAi({ status: 'working' });
    const draft = await composeProfileDraftAction(about, profile.role);
    if (!draft) {
      setAi({ status: 'failed' });
      return;
    }
    setBio(draft.bio);
    if (draft.services.length > 0) setServices(draft.services);
    if (draft.crops.length > 0) setCrops(draft.crops);
    setAi({ status: 'done' });
  };

  const save = async () => {
    const nextErrors = {
      province: location.province ? undefined : 'Elegí una provincia.',
      city: location.city?.trim() ? undefined : 'Elegí una ciudad.',
      provinces:
        !byRadius && scope === 'Provinces' && provinces.length === 0
          ? 'Elegí al menos una opción.'
          : undefined,
    };
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

    setFailure(null);
    setSaving(true);
    const result = await updateProfessionalProfileAction({
      bio,
      services,
      crops: crops as CropType[],
      country: location.country,
      countryCode: location.countryCode,
      province: location.province,
      provinceCode: location.provinceCode,
      city: location.city,
      coverageScope: byRadius ? 'Radius' : scope,
      coveredProvinces: provinces,
      coverageRadiusKm: Number(radius),
    });
    setSaving(false);

    if (result.status === 'ok') onSaved();
    else if (result.status === 'invalid') setFailure(result.message);
    else if (result.status === 'unauthorized')
      setFailure('Tu sesión venció. Volvé a ingresar para guardar.');
    else setFailure('No pudimos guardar los cambios. Probá de nuevo en unos minutos.');
  };

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-6 pb-6">
        <section className="flex flex-col gap-3">
          <Field>
            <FieldLabel htmlFor={aboutId}>Contanos qué hacés</FieldLabel>
            <Textarea
              id={aboutId}
              value={about}
              maxLength={ABOUT_MAX_LENGTH}
              rows={4}
              placeholder="Ej: Soy ingeniero agrónomo, trabajo con soja y maíz en el sur de Santa Fe y hago monitoreo de malezas."
              onChange={(event) => setAbout(event.target.value)}
            />
            <FieldDescription>
              La IA arma tu presentación y marca los servicios y cultivos que nombrás. Después lo
              revisás.
            </FieldDescription>
          </Field>
          <Button
            type="button"
            variant="outline"
            className="self-start"
            disabled={about.trim().length < ABOUT_MIN_LENGTH}
            loading={ai.status === 'working'}
            loadingText="Armando…"
            onClick={() => void composeWithAi()}
          >
            <MdOutlineAutoAwesome data-icon="inline-start" aria-hidden />
            Armar con IA
          </Button>
          <p role="status" className="text-body-sm text-muted-foreground">
            {ai.status === 'done' && 'Listo: revisá la presentación y lo que quedó marcado.'}
            {ai.status === 'failed' && 'No pudimos armarlo con IA. Completalo a mano.'}
          </p>
        </section>

        <Field>
          <FieldLabel htmlFor={bioId}>Presentación</FieldLabel>
          <Textarea
            id={bioId}
            value={bio}
            maxLength={BIO_MAX_LENGTH}
            rows={4}
            onChange={(event) => setBio(event.target.value)}
          />
          <FieldDescription>
            {bio.length} de {BIO_MAX_LENGTH} caracteres. Se ve en tu perfil público.
          </FieldDescription>
        </Field>

        {serviceOptions.length > 0 && (
          <ChoiceGroup
            label="Servicios que ofrecés"
            multiple
            options={serviceOptions}
            value={services}
            onValueChange={setServices}
          />
        )}

        <ChoiceGroup
          label="Cultivos que atendés"
          multiple
          options={CROP_OPTIONS}
          value={crops}
          onValueChange={setCrops}
        />

        <section className="flex flex-col gap-4">
          <h3 className="text-body text-foreground font-semibold">Zona de trabajo</h3>
          <LocationFields
            field={{ levels: ['country', 'province', 'city'], cityRequired: true }}
            values={location}
            errors={errors}
            onChange={(patch) => setLocation((current) => ({ ...current, ...patch }))}
          />
          {byRadius ? (
            <Field>
              <FieldLabel htmlFor={radiusId}>Radio de cobertura</FieldLabel>
              <NativeSelect
                id={radiusId}
                className="w-full"
                value={radius}
                onChange={(event) => setRadius(event.target.value)}
              >
                {RADIUS_OPTIONS.map((km) => (
                  <NativeSelectOption key={km} value={String(km)}>
                    {km} km a la redonda
                  </NativeSelectOption>
                ))}
              </NativeSelect>
              <FieldDescription>Se mide desde tu ciudad.</FieldDescription>
            </Field>
          ) : (
            <>
              <ChoiceGroup
                label="Dónde atendés"
                options={REMOTE_SCOPES}
                value={[scope]}
                onValueChange={([next]) =>
                  setScope(next === 'Provinces' ? 'Provinces' : 'Nationwide')
                }
              />
              {scope === 'Provinces' && (
                <ChoiceGroup
                  label="Provincias que atendés"
                  multiple
                  options={PROVINCE_OPTIONS}
                  value={provinces}
                  error={errors.provinces}
                  onValueChange={setProvinces}
                />
              )}
            </>
          )}
        </section>

        {failure && (
          <Alert variant="destructive" role="alert">
            <MdOutlineErrorOutline aria-hidden />
            <AlertDescription>{failure}</AlertDescription>
          </Alert>
        )}
      </div>

      <DrawerFooter className="border-border bg-card mt-0 flex-col-reverse gap-2 border-t px-6 py-4 sm:flex-row sm:justify-end">
        <DrawerClose render={<Button type="button" variant="outline" />}>Cancelar</DrawerClose>
        <Button type="button" loading={saving} loadingText="Guardando…" onClick={() => void save()}>
          Guardar cambios
        </Button>
      </DrawerFooter>
    </>
  );
}

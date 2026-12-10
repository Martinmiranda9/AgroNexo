'use client';

import { useMemo, useState } from 'react';
import {
  MdErrorOutline,
  MdOutlineInfo,
  MdOutlineLock,
  MdOutlinePriorityHigh,
} from 'react-icons/md';
import {
  addCampaignPlanEntryAction,
  deleteCampaignPlanEntryAction,
  updateCampaignPlanEntryAction,
} from '@/core/actions/campaign-plan.action';
import {
  EXPECTED_YIELD_MAX,
  VARIETY_MAX,
  type CampaignPlan,
  type CampaignPlanEntry,
  type CampaignPlanLot,
} from '@/core/models/campaign-plan.model';
import type { CropSequence, CropType, SeedingRateUnit } from '@/core/models/farm-dashboard.model';
import { Alert, AlertDescription } from '@/ui/components/Alert';
import { Button } from '@/ui/components/Button';
import { Combobox } from '@/ui/components/Combobox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/ui/components/Dialog';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/ui/components/Field';
import { Input } from '@/ui/components/Input';
import { NativeSelect, NativeSelectOption } from '@/ui/components/NativeSelect';
import { NumberInput } from '@/ui/components/NumberInput';
import { ToggleGroup, ToggleGroupItem } from '@/ui/components/ToggleGroup';
import { CROP_OPTIONS, cropLabel, formatFullDate, numberLabel } from '../../lib/dashboard-view';
import {
  DEFAULT_SEEDING_UNIT,
  SEEDING_UNIT_LABEL,
  SEEDING_UNIT_OPTIONS,
  SEQUENCE_LABEL,
  SEQUENCE_OPTIONS,
} from '../../lib/plan-view';
import FormDrawer, { FormShell, failureCopy } from '../dashboard/FormDrawer';

/** Planificar un cultivo nuevo (en un lote elegido o a elegir) o corregir uno del plan. */
export type PlanEntryDrawerMode =
  | { kind: 'new'; lot: CampaignPlanLot | null }
  | { kind: 'edit'; lot: CampaignPlanLot; entry: CampaignPlanEntry };

interface PlanEntryFormProps {
  mode: PlanEntryDrawerMode;
  farmId: string;
  plan: CampaignPlan;
  onClose: () => void;
  onSaved: (message: string) => void;
}

/** El primer lugar libre del lote (primera o segunda); si están los dos, primera. */
function freeSequence(lot: CampaignPlanLot | null): CropSequence {
  return SEQUENCE_OPTIONS.find((s) => !lot?.entries.some((e) => e.sequence === s)) ?? 'First';
}

function PlanEntryForm({ mode, farmId, plan, onClose, onSaved }: PlanEntryFormProps) {
  const editing = mode.kind === 'edit' ? mode.entry : null;
  const [lotId, setLotId] = useState(mode.lot?.lotId ?? plan.lots[0]?.lotId ?? '');
  const lot = plan.lots.find((l) => l.lotId === lotId) ?? null;

  const [crop, setCrop] = useState<CropType>(editing?.crop ?? 'Soybean');
  const [sequence, setSequence] = useState<CropSequence>(
    editing?.sequence ?? freeSequence(mode.lot)
  );
  const [variety, setVariety] = useState(editing?.variety ?? '');
  const [seedingRate, setSeedingRate] = useState<number>(editing?.seedingRate ?? NaN);
  const [unit, setUnit] = useState<SeedingRateUnit>(
    editing?.seedingRateUnit ?? DEFAULT_SEEDING_UNIT[editing?.crop ?? 'Soybean']
  );
  const [hectares, setHectares] = useState<number>(
    editing?.plannedHectares ?? mode.lot?.lotHectares ?? NaN
  );
  const [plannedSowingDate, setPlannedSowingDate] = useState(editing?.plannedSowingDate ?? '');
  const [expectedHarvestDate, setExpectedHarvestDate] = useState(
    editing?.expectedHarvestDate ?? ''
  );
  const [expectedYield, setExpectedYield] = useState<number>(editing?.expectedYieldKgPerHa ?? NaN);
  const [touched, setTouched] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [removePending, setRemovePending] = useState(false);
  const [removeError, setRemoveError] = useState<string | null>(null);

  // Cambiar el cultivo de un lote ya sembrado, o sacarlo, es solo del productor.
  const cropLocked = Boolean(editing?.isSown) && !plan.canChangeSownCrops;
  const canRemove = editing !== null && (!editing.isSown || plan.canChangeSownCrops);

  const varietyOptions = useMemo(
    () =>
      (plan.varieties.find((v) => v.crop === crop)?.varieties ?? []).map((v) => ({
        value: v,
        label: v,
      })),
    [plan.varieties, crop]
  );

  const sequenceTaken = Boolean(
    lot?.entries.some((e) => e.sequence === sequence && e.id !== editing?.id)
  );
  const lotError = lot ? null : 'Elegí el lote.';
  const sequenceError = sequenceTaken
    ? `${lot?.lotName} ya tiene un cultivo de ${SEQUENCE_LABEL[sequence].toLowerCase()}.`
    : null;
  const hectaresError =
    Number.isFinite(hectares) && hectares <= 0
      ? 'Las hectáreas tienen que ser mayores a cero.'
      : null;
  const harvestError =
    plannedSowingDate && expectedHarvestDate && expectedHarvestDate <= plannedSowingDate
      ? 'La cosecha tiene que ser posterior a la siembra planificada.'
      : null;
  const yieldError =
    Number.isFinite(expectedYield) && (expectedYield <= 0 || expectedYield > EXPECTED_YIELD_MAX)
      ? 'El rinde esperado tiene que ser mayor a cero.'
      : null;
  const plannedForYield = Number.isFinite(hectares) ? hectares : (lot?.lotHectares ?? NaN);
  const expectedTonnes =
    Number.isFinite(expectedYield) && expectedYield > 0 && Number.isFinite(plannedForYield)
      ? (expectedYield * plannedForYield) / 1000
      : null;
  const exceeds = lot !== null && Number.isFinite(hectares) && hectares > lot.lotHectares;

  const input = () => ({
    crop,
    sequence,
    variety: variety || null,
    seedingRate: Number.isFinite(seedingRate) ? seedingRate : null,
    seedingRateUnit: Number.isFinite(seedingRate) ? unit : null,
    plannedHectares: Number.isFinite(hectares) ? hectares : null,
    plannedSowingDate: plannedSowingDate || null,
    expectedHarvestDate: expectedHarvestDate || null,
    expectedYieldKgPerHa: Number.isFinite(expectedYield) ? expectedYield : null,
  });

  const submit = async () => {
    if (!lot) return 'Elegí el lote.';
    const outcome = editing
      ? await updateCampaignPlanEntryAction(farmId, plan.campaignId, editing.id, input())
      : await addCampaignPlanEntryAction(farmId, plan.campaignId, { lotId: lot.lotId, ...input() });
    if (outcome.status === 'ok') {
      onSaved(
        editing
          ? `Guardaste ${cropLabel(crop).toLowerCase()} en ${lot.lotName}`
          : `Planificaste ${cropLabel(crop).toLowerCase()} en ${lot.lotName}`
      );
      return null;
    }
    return failureCopy(outcome);
  };

  const confirmRemove = async () => {
    if (!editing || !lot) return;
    setRemovePending(true);
    setRemoveError(null);
    const outcome = await deleteCampaignPlanEntryAction(farmId, plan.campaignId, editing.id);
    setRemovePending(false);
    if (outcome.status === 'ok') {
      setRemoving(false);
      onSaved(`Sacaste ${cropLabel(editing.crop).toLowerCase()} de ${lot.lotName} del plan`);
    } else {
      setRemoveError(failureCopy(outcome));
    }
  };

  const sownNote = editing?.isSown
    ? `Sembradas ${numberLabel(editing.sownHectares)} de ${numberLabel(editing.plannedHectares)} ha${
        editing.actualSowingDate ? ` desde el ${formatFullDate(editing.actualSowingDate)}` : ''
      }, según las actividades de Siembra del lote.`
    : 'Todavía no se sembró. Lo sembrado se completa con las actividades de Siembra del lote.';

  return (
    <FormShell
      onClose={onClose}
      title={editing ? 'Editar cultivo' : 'Planificar cultivo'}
      description={
        lot
          ? `${lot.lotName} · ${numberLabel(lot.lotHectares)} ha · campaña ${plan.campaignName}`
          : `Campaña ${plan.campaignName}`
      }
      submitLabel={editing ? 'Guardar' : 'Planificar'}
      pendingLabel="Guardando…"
      validate={() => {
        setTouched(true);
        return !lotError && !sequenceError && !hectaresError && !harvestError && !yieldError;
      }}
      onSubmit={submit}
      secondaryAction={
        canRemove && (
          <Button type="button" variant="destructive" size="lg" onClick={() => setRemoving(true)}>
            Sacar del plan
          </Button>
        )
      }
    >
      {mode.kind === 'new' && mode.lot === null && (
        <Field data-invalid={touched && lotError ? true : undefined}>
          <FieldLabel htmlFor="plan-lot">Lote</FieldLabel>
          <NativeSelect
            id="plan-lot"
            value={lotId}
            onChange={(event) => {
              const next = plan.lots.find((l) => l.lotId === event.target.value) ?? null;
              setLotId(event.target.value);
              setSequence(freeSequence(next));
              if (next) setHectares(next.lotHectares);
            }}
          >
            {plan.lots.map((l) => (
              <NativeSelectOption key={l.lotId} value={l.lotId}>
                {l.lotName} · {numberLabel(l.lotHectares)} ha
              </NativeSelectOption>
            ))}
          </NativeSelect>
          {touched && lotError && <FieldError>{lotError}</FieldError>}
        </Field>
      )}

      <Field>
        <FieldLabel htmlFor="plan-crop">Cultivo</FieldLabel>
        <NativeSelect
          id="plan-crop"
          value={crop}
          disabled={cropLocked}
          aria-describedby={cropLocked ? 'plan-crop-locked' : undefined}
          onChange={(event) => {
            const next = event.target.value as CropType;
            setCrop(next);
            setUnit(DEFAULT_SEEDING_UNIT[next]);
            setVariety('');
          }}
        >
          {CROP_OPTIONS.map((option) => (
            <NativeSelectOption key={option} value={option}>
              {cropLabel(option)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        {cropLocked && (
          <FieldDescription id="plan-crop-locked" className="flex items-center gap-1.5">
            <MdOutlineLock aria-hidden />
            El lote ya se sembró: solo el productor cambia el cultivo.
          </FieldDescription>
        )}
      </Field>

      <Field data-invalid={touched && sequenceError ? true : undefined}>
        <FieldLabel id="plan-sequence-label">Va de</FieldLabel>
        <ToggleGroup
          aria-labelledby="plan-sequence-label"
          variant="segmented"
          spacing={2}
          value={[sequence]}
          onValueChange={(next) => {
            if (next[0]) setSequence(next[0] as CropSequence);
          }}
          className="w-max"
        >
          {SEQUENCE_OPTIONS.map((option) => (
            <ToggleGroupItem key={option} value={option}>
              {SEQUENCE_LABEL[option]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        {touched && sequenceError && <FieldError>{sequenceError}</FieldError>}
      </Field>

      <Field>
        <FieldLabel htmlFor="plan-variety">Variedad o híbrido (opcional)</FieldLabel>
        <Combobox
          id="plan-variety"
          options={varietyOptions}
          value={variety}
          onValueChange={(next) => setVariety(next.slice(0, VARIETY_MAX))}
          allowCustomValue
          placeholder="DM 46i20"
          searchPlaceholder="Escribí la variedad…"
          emptyMessage="Escribí la variedad para cargarla."
          aria-describedby="plan-variety-hint"
        />
        <FieldDescription id="plan-variety-hint">
          {varietyOptions.length > 0
            ? 'Te sugerimos las que ya se cargaron en el campo.'
            : 'Escribila como figura en la bolsa.'}
        </FieldDescription>
      </Field>

      <div className="flex flex-col gap-1.5">
        <FieldLabel htmlFor="plan-rate">Densidad (opcional)</FieldLabel>
        <div className="flex flex-wrap items-center gap-2">
          <NumberInput
            id="plan-rate"
            name="plan-rate"
            className="max-w-40"
            min={0}
            value={seedingRate}
            onValueChange={setSeedingRate}
          />
          <ToggleGroup
            aria-label="Unidad de la densidad"
            variant="segmented"
            spacing={2}
            value={[unit]}
            onValueChange={(next) => {
              if (next[0]) setUnit(next[0] as SeedingRateUnit);
            }}
          >
            {SEEDING_UNIT_OPTIONS.map((option) => (
              <ToggleGroupItem key={option} value={option}>
                {SEEDING_UNIT_LABEL[option]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <FieldLabel htmlFor="plan-hectares">Hectáreas planificadas</FieldLabel>
        <NumberInput
          id="plan-hectares"
          name="plan-hectares"
          className="max-w-40"
          min={0}
          value={hectares}
          onValueChange={setHectares}
        />
        {touched && hectaresError ? (
          <FieldError>{hectaresError}</FieldError>
        ) : exceeds && lot ? (
          <Alert variant="warning" role="status">
            <MdOutlinePriorityHigh aria-hidden />
            <AlertDescription>
              Son más que las {numberLabel(lot.lotHectares)} ha del lote. Podés guardarlo igual.
            </AlertDescription>
          </Alert>
        ) : (
          <FieldDescription>Si lo dejás vacío, se toman las hectáreas del lote.</FieldDescription>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="plan-sowing">Siembra planificada (opcional)</FieldLabel>
          <Input
            id="plan-sowing"
            type="date"
            value={plannedSowingDate}
            onChange={(event) => setPlannedSowingDate(event.target.value)}
          />
        </Field>
        <Field data-invalid={touched && harvestError ? true : undefined}>
          <FieldLabel htmlFor="plan-harvest">Cosecha prevista (opcional)</FieldLabel>
          <Input
            id="plan-harvest"
            type="date"
            value={expectedHarvestDate}
            onChange={(event) => setExpectedHarvestDate(event.target.value)}
            aria-invalid={touched && harvestError !== null}
          />
          {touched && harvestError && <FieldError>{harvestError}</FieldError>}
        </Field>
      </div>

      <Field data-invalid={touched && yieldError ? true : undefined}>
        <FieldLabel htmlFor="plan-yield">Rinde esperado (opcional)</FieldLabel>
        <div className="flex items-center gap-2">
          <NumberInput
            id="plan-yield"
            name="plan-yield"
            className="max-w-40"
            min={0}
            step={100}
            value={expectedYield}
            onValueChange={setExpectedYield}
            aria-describedby="plan-yield-hint"
          />
          <span className="text-body-sm text-muted-foreground">kg/ha</span>
        </div>
        {touched && yieldError ? (
          <FieldError>{yieldError}</FieldError>
        ) : (
          <FieldDescription id="plan-yield-hint">
            {expectedTonnes !== null
              ? `Producción esperada: ${numberLabel(expectedTonnes)} t. `
              : ''}
            Sirve para el presupuesto y el margen estimado mientras no haya cosecha.
          </FieldDescription>
        )}
      </Field>

      {editing && (
        <Alert variant="info">
          <MdOutlineInfo aria-hidden />
          <AlertDescription>{sownNote}</AlertDescription>
        </Alert>
      )}

      <Dialog
        open={removing}
        onOpenChange={(open) => !removePending && !open && setRemoving(false)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              ¿Sacar {editing ? cropLabel(editing.crop).toLowerCase() : 'el cultivo'} de{' '}
              {lot?.lotName}?
            </DialogTitle>
            <DialogDescription>
              {editing?.isSown
                ? 'El lote ya se sembró: las actividades quedan, pero deja de contar en el avance del plan.'
                : 'El lote queda sin ese cultivo en la campaña. Lo podés volver a planificar.'}
            </DialogDescription>
          </DialogHeader>
          {removeError && (
            <Alert variant="destructive" role="alert">
              <MdErrorOutline aria-hidden />
              <AlertDescription>{removeError}</AlertDescription>
            </Alert>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={() => setRemoving(false)}
              disabled={removePending}
            >
              Volver
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="lg"
              onClick={() => void confirmRemove()}
              loading={removePending}
              loadingText="Sacando…"
            >
              Sacar del plan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </FormShell>
  );
}

interface PlanEntryDrawerProps extends Omit<PlanEntryFormProps, 'mode'> {
  mode: PlanEntryDrawerMode | null;
}

/** Alta o edición de un cultivo del plan: el productor o el agrónomo del equipo. */
export default function PlanEntryDrawer({ mode, ...props }: PlanEntryDrawerProps) {
  // Al cerrar, el formulario sigue con lo último que mostró para que la animación no quede vacía.
  const [shown, setShown] = useState(mode);
  if (mode && mode !== shown) setShown(mode);

  return (
    <FormDrawer open={mode !== null} onClose={props.onClose}>
      {shown && <PlanEntryForm mode={shown} {...props} />}
    </FormDrawer>
  );
}

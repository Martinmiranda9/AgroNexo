'use client';

import { useState } from 'react';
import { MdErrorOutline, MdOutlineInfo } from 'react-icons/md';
import { clearHarvestAction, recordHarvestAction } from '@/core/actions/harvest.action';
import {
  MOISTURE_MAX,
  type CampaignHarvest,
  type HarvestAmountMode,
  type HarvestEntry,
} from '@/core/models/harvest.model';
import { Alert, AlertDescription } from '@/ui/components/Alert';
import { Button } from '@/ui/components/Button';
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
import { numberLabel, todayIso } from '../../lib/dashboard-view';
import {
  convertHarvestAmount,
  harvestCropLabel,
  harvestKg,
  isHarvested,
  kgPerHaLabel,
  kgPerHectare,
  previewDeviation,
  tonnesLabel,
} from '../../lib/harvest-view';
import { deviationLabel } from '../../lib/work-order-view';
import FormDrawer, { FormShell, failureCopy } from '../dashboard/FormDrawer';

const MODE_LABEL: Record<HarvestAmountMode, string> = {
  tonnes: 'Toneladas totales',
  kgPerHa: 'kg por hectárea',
};

interface HarvestFormProps {
  farmId: string;
  harvest: CampaignHarvest;
  /** El cultivo con el que se abre (lo puede cambiar quien carga). */
  entry: HarvestEntry;
  onClose: () => void;
  onSaved: (message: string) => void;
}

function HarvestForm({ farmId, harvest, entry: initial, onClose, onSaved }: HarvestFormProps) {
  const [lotCropId, setLotCropId] = useState(initial.lotCropId);
  const entry = harvest.entries.find((e) => e.lotCropId === lotCropId) ?? initial;

  const startFrom = (e: HarvestEntry) => ({
    hectares: e.harvestedHectares ?? e.plannedHectares,
    amount: e.totalYieldKg !== null ? e.totalYieldKg / 1000 : NaN,
    moisture: e.moisturePercent ?? NaN,
    date: e.harvestedOn ?? todayIso(),
  });

  const [hectares, setHectares] = useState<number>(startFrom(initial).hectares);
  const [mode, setMode] = useState<HarvestAmountMode>('tonnes');
  const [amount, setAmount] = useState<number>(startFrom(initial).amount);
  const [moisture, setMoisture] = useState<number>(startFrom(initial).moisture);
  const [harvestedOn, setHarvestedOn] = useState(startFrom(initial).date);
  const [touched, setTouched] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [clearPending, setClearPending] = useState(false);
  const [clearError, setClearError] = useState<string | null>(null);

  const pick = (next: HarvestEntry) => {
    const start = startFrom(next);
    setLotCropId(next.lotCropId);
    setHectares(start.hectares);
    setMode('tonnes');
    setAmount(start.amount);
    setMoisture(start.moisture);
    setHarvestedOn(start.date);
  };

  const hectaresError =
    Number.isFinite(hectares) && hectares <= 0
      ? 'Las hectáreas tienen que ser mayores a cero.'
      : null;
  const amountError = !(amount > 0) ? 'Cargá la producción.' : null;
  const moistureError =
    Number.isFinite(moisture) && (moisture < 0 || moisture > MOISTURE_MAX)
      ? 'La humedad va de 0 a 100 %.'
      : null;
  const dateError = !harvestedOn
    ? 'Elegí la fecha de cosecha.'
    : harvestedOn > todayIso()
      ? 'La fecha de cosecha no puede ser futura.'
      : null;

  const effectiveHectares = Number.isFinite(hectares) ? hectares : entry.plannedHectares;
  const kg = harvestKg(mode, amount, effectiveHectares);
  const previewKgPerHa = kg > 0 ? kgPerHectare(kg, effectiveHectares) : 0;
  const deviation = previewDeviation(previewKgPerHa, entry.expectedYieldKgPerHa);

  const fromManual = entry.source === 'Manual';
  const fromOrders = entry.orderCount > 0;

  const submit = async () => {
    const outcome = await recordHarvestAction(farmId, harvest.campaignId, entry.lotCropId, {
      harvestedHectares: Number.isFinite(hectares) ? hectares : null,
      mode,
      amount,
      moisturePercent: Number.isFinite(moisture) ? moisture : null,
      harvestedOn,
    });
    if (outcome.status === 'ok') {
      onSaved(`Guardaste la cosecha de ${entry.lotName}`);
      return null;
    }
    return failureCopy(outcome);
  };

  const confirmClear = async () => {
    setClearPending(true);
    setClearError(null);
    const outcome = await clearHarvestAction(farmId, harvest.campaignId, entry.lotCropId);
    setClearPending(false);
    if (outcome.status === 'ok') {
      setClearing(false);
      onSaved(
        fromOrders
          ? `${entry.lotName} vuelve a sumar sus órdenes de cosecha`
          : `Borraste la cosecha de ${entry.lotName}`
      );
    } else {
      setClearError(failureCopy(outcome));
    }
  };

  return (
    <FormShell
      onClose={onClose}
      title={isHarvested(entry) ? 'Corregir cosecha' : 'Cargar cosecha'}
      description={[entry.lotName, harvestCropLabel(entry), entry.variety]
        .filter(Boolean)
        .join(' · ')}
      submitLabel="Guardar cosecha"
      pendingLabel="Guardando…"
      validate={() => {
        setTouched(true);
        return !hectaresError && !amountError && !moistureError && !dateError;
      }}
      onSubmit={submit}
      secondaryAction={
        fromManual && (
          <Button type="button" variant="destructive" size="lg" onClick={() => setClearing(true)}>
            {fromOrders ? 'Volver a las órdenes' : 'Borrar la cosecha'}
          </Button>
        )
      }
    >
      <Field>
        <FieldLabel htmlFor="harvest-crop">Lote y cultivo</FieldLabel>
        <NativeSelect
          id="harvest-crop"
          value={lotCropId}
          onChange={(event) => {
            const next = harvest.entries.find((e) => e.lotCropId === event.target.value);
            if (next) pick(next);
          }}
        >
          {harvest.entries.map((e) => (
            <NativeSelectOption key={e.lotCropId} value={e.lotCropId}>
              {e.lotName} · {harvestCropLabel(e)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </Field>

      {fromOrders && (
        <Alert variant="info" role="status">
          <MdOutlineInfo aria-hidden />
          <AlertDescription>
            {fromManual
              ? `Está cargada a mano y manda sobre ${entry.orderCount === 1 ? 'la orden' : `las ${entry.orderCount} órdenes`} de cosecha del lote.`
              : `${entry.orderCount === 1 ? 'La orden de cosecha de este lote suma' : `Las ${entry.orderCount} órdenes de cosecha de este lote suman`} ${tonnesLabel(entry.totalYieldKg ?? 0)}. Lo que cargues acá manda sobre las órdenes.`}
          </AlertDescription>
        </Alert>
      )}

      <Field data-invalid={touched && hectaresError ? true : undefined}>
        <FieldLabel htmlFor="harvest-hectares">Hectáreas cosechadas</FieldLabel>
        <NumberInput
          id="harvest-hectares"
          className="max-w-40"
          min={0}
          value={hectares}
          onValueChange={setHectares}
        />
        <FieldDescription>Planificadas: {numberLabel(entry.plannedHectares)} ha.</FieldDescription>
        {touched && hectaresError && <FieldError>{hectaresError}</FieldError>}
      </Field>

      <Field data-invalid={touched && amountError ? true : undefined}>
        <FieldLabel id="harvest-amount-label" htmlFor="harvest-amount">
          Producción
        </FieldLabel>
        <ToggleGroup
          aria-label="Cómo cargás la producción"
          variant="segmented"
          spacing={2}
          value={[mode]}
          onValueChange={(next) => {
            const nextMode = next[0] as HarvestAmountMode | undefined;
            if (!nextMode || nextMode === mode) return;
            setAmount(convertHarvestAmount(mode, amount, effectiveHectares));
            setMode(nextMode);
          }}
          className="w-max"
        >
          {(Object.keys(MODE_LABEL) as HarvestAmountMode[]).map((option) => (
            <ToggleGroupItem key={option} value={option}>
              {MODE_LABEL[option]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <div className="flex items-center gap-2">
          <NumberInput
            id="harvest-amount"
            aria-describedby="harvest-amount-unit"
            className="max-w-48"
            min={0}
            step={mode === 'tonnes' ? 0.1 : 10}
            value={amount}
            onValueChange={setAmount}
          />
          <span id="harvest-amount-unit" className="text-body-sm text-muted-foreground">
            {mode === 'tonnes' ? 't' : 'kg/ha'}
          </span>
        </div>
        {touched && amountError && <FieldError>{amountError}</FieldError>}
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field data-invalid={touched && moistureError ? true : undefined}>
          <FieldLabel htmlFor="harvest-moisture">Humedad (opcional)</FieldLabel>
          <div className="flex items-center gap-2">
            <NumberInput
              id="harvest-moisture"
              min={0}
              max={MOISTURE_MAX}
              step={0.1}
              value={moisture}
              onValueChange={setMoisture}
            />
            <span className="text-body-sm text-muted-foreground">%</span>
          </div>
          {touched && moistureError && <FieldError>{moistureError}</FieldError>}
        </Field>
        <Field data-invalid={touched && dateError ? true : undefined}>
          <FieldLabel htmlFor="harvest-date">Fecha de cosecha</FieldLabel>
          <Input
            id="harvest-date"
            type="date"
            max={todayIso()}
            value={harvestedOn}
            onChange={(event) => setHarvestedOn(event.target.value)}
            aria-invalid={touched && dateError !== null}
          />
          {touched && dateError && <FieldError>{dateError}</FieldError>}
        </Field>
      </div>

      <Alert role="status" aria-live="polite">
        <MdOutlineInfo aria-hidden />
        <AlertDescription>
          {kg > 0 ? (
            <>
              Queda en <strong className="text-foreground">{kgPerHaLabel(previewKgPerHa)}</strong>:{' '}
              {tonnesLabel(kg)} en {numberLabel(effectiveHectares)} ha
              {entry.expectedYieldKgPerHa !== null &&
                ` · esperado ${kgPerHaLabel(entry.expectedYieldKgPerHa)}${
                  deviation !== null ? ` (${deviationLabel(deviation)})` : ''
                }`}
              .
            </>
          ) : (
            'Cargá las hectáreas y la producción para ver el rinde.'
          )}
        </AlertDescription>
      </Alert>

      <Dialog open={clearing} onOpenChange={(open) => !clearPending && !open && setClearing(false)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {fromOrders
                ? `¿Volver a las órdenes en ${entry.lotName}?`
                : `¿Borrar la cosecha de ${entry.lotName}?`}
            </DialogTitle>
            <DialogDescription>
              {fromOrders
                ? 'Se borra lo cargado a mano y el rinde vuelve a sumar las órdenes de cosecha finalizadas.'
                : 'Se borra lo cargado a mano y el lote queda sin cosechar.'}
            </DialogDescription>
          </DialogHeader>
          {clearError && (
            <Alert variant="destructive" role="alert">
              <MdErrorOutline aria-hidden />
              <AlertDescription>{clearError}</AlertDescription>
            </Alert>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={() => setClearing(false)}
              disabled={clearPending}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="lg"
              onClick={() => void confirmClear()}
              loading={clearPending}
              loadingText="Borrando…"
            >
              {fromOrders ? 'Volver a las órdenes' : 'Borrar la cosecha'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </FormShell>
  );
}

interface HarvestDrawerProps extends Omit<HarvestFormProps, 'entry'> {
  entry: HarvestEntry | null;
}

/** Carga o corrección a mano de la cosecha de un cultivo: el productor o el agrónomo del equipo. */
export default function HarvestDrawer({ entry, ...props }: HarvestDrawerProps) {
  // Al cerrar, el formulario sigue con lo último que mostró para que la animación no quede vacía.
  const [shown, setShown] = useState(entry);
  if (entry && entry !== shown) setShown(entry);

  return (
    <FormDrawer open={entry !== null} onClose={props.onClose}>
      {shown && <HarvestForm key={shown.lotCropId} entry={shown} {...props} />}
    </FormDrawer>
  );
}

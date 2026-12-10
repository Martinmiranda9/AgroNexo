'use client';

import { useState } from 'react';
import { MdErrorOutline } from 'react-icons/md';
import {
  createTaxDeadlineTemplateAction,
  deleteTaxDeadlineTemplateAction,
  updateTaxDeadlineTemplateAction,
} from '@/core/actions/tax-deadlines.action';
import {
  MONTH_NAMES,
  TAX_DEADLINE_DEFAULT_NOTICE_DAYS,
  TAX_DEADLINE_KINDS,
  TAX_DEADLINE_KIND_LABEL,
  TAX_DEADLINE_MAX_NOTICE_DAYS,
  TAX_DEADLINE_RECURRENCES,
  TAX_DEADLINE_RECURRENCE_LABEL,
  TAX_DEADLINE_TITLE_MAX,
  nextTaxDeadlineDates,
  taxDeadlineName,
  validateTaxDeadlineTemplate,
  type TaxDeadlineKind,
  type TaxDeadlineRecurrence,
  type TaxDeadlineTemplate,
  type TaxDeadlineTemplateInput,
} from '@/core/models/tax-deadline.model';
import type { FarmTaxEntity } from '@/core/models/tax-entity.model';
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
import { todayIso } from '../../lib/dashboard-view';
import { formatCheckedOn, taxDeadlineShortDate } from '../../lib/tax-view';
import FormDrawer, { FormShell, failureCopy } from '../dashboard/FormDrawer';

interface TaxDeadlineFormProps {
  farmId: string;
  taxEntity: FarmTaxEntity;
  /** `null`: alta de un vencimiento nuevo. */
  template: TaxDeadlineTemplate | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}

/** "18/11, 18/12 y 18/1"; con una sola fecha va con el año. */
function previewLabel(dates: string[]): string {
  if (dates.length === 0) return 'Elegí una fecha de hoy en adelante.';
  if (dates.length === 1) return formatCheckedOn(dates[0]);
  const short = dates.map(taxDeadlineShortDate);
  return `${short.slice(0, -1).join(', ')} y ${short[short.length - 1]}`;
}

function TaxDeadlineForm({ farmId, taxEntity, template, onClose, onSaved }: TaxDeadlineFormProps) {
  const today = todayIso();
  const [kind, setKind] = useState<TaxDeadlineKind>(template?.kind ?? 'Vat');
  const [title, setTitle] = useState(template?.title ?? '');
  const [recurrence, setRecurrence] = useState<TaxDeadlineRecurrence>(
    template?.recurrence ?? 'Monthly'
  );
  const [dayOfMonth, setDayOfMonth] = useState<number>(template?.dayOfMonth ?? 20);
  const [month, setMonth] = useState<number>(template?.month ?? 5);
  const [onceDate, setOnceDate] = useState(template?.onceDate ?? '');
  const [noticeDays, setNoticeDays] = useState<number>(
    template?.noticeDays ?? TAX_DEADLINE_DEFAULT_NOTICE_DAYS
  );
  const [touched, setTouched] = useState(false);

  const [removing, setRemoving] = useState(false);
  const [removePending, setRemovePending] = useState(false);
  const [removeError, setRemoveError] = useState<string | null>(null);

  const input: TaxDeadlineTemplateInput = {
    kind,
    title: kind === 'Other' ? title : null,
    recurrence,
    dayOfMonth: recurrence === 'Once' ? null : dayOfMonth,
    month: recurrence === 'Yearly' ? month : null,
    onceDate: recurrence === 'Once' ? onceDate : null,
    noticeDays,
  };
  const error = validateTaxDeadlineTemplate(input);
  const titleError = kind === 'Other' && !title.trim() ? 'Escribí qué vence.' : null;
  const nextDates = nextTaxDeadlineDates(input, today);
  const pastOnce = recurrence === 'Once' && !!onceDate && onceDate < today;

  const submit = async () => {
    const outcome = template
      ? await updateTaxDeadlineTemplateAction(farmId, taxEntity.id, template.id, input)
      : await createTaxDeadlineTemplateAction(farmId, taxEntity.id, input);
    if (outcome.status === 'ok') {
      onSaved(template ? 'Guardaste los cambios del vencimiento' : 'Cargaste el vencimiento');
      return null;
    }
    return failureCopy(outcome);
  };

  const confirmRemove = async () => {
    if (!template) return;
    setRemovePending(true);
    setRemoveError(null);
    const outcome = await deleteTaxDeadlineTemplateAction(farmId, taxEntity.id, template.id);
    setRemovePending(false);
    if (outcome.status === 'ok') {
      setRemoving(false);
      onSaved(`Borraste ${taxDeadlineName(template)}`);
      return;
    }
    setRemoveError(failureCopy(outcome));
  };

  return (
    <FormShell
      onClose={onClose}
      title={template ? 'Editar vencimiento' : 'Nuevo vencimiento'}
      description={
        template
          ? 'Los pendientes de hoy en adelante se rehacen con lo nuevo; lo presentado y lo pagado queda.'
          : `Se carga una vez y se repite solo. CUIT ${taxEntity.formattedCuit}.`
      }
      submitLabel={template ? 'Guardar cambios' : 'Guardar vencimiento'}
      pendingLabel="Guardando…"
      validate={() => {
        setTouched(true);
        return !error && !pastOnce;
      }}
      onSubmit={submit}
      secondaryAction={
        template && (
          <Button type="button" variant="destructive" size="lg" onClick={() => setRemoving(true)}>
            Borrar
          </Button>
        )
      }
    >
      <Field>
        <FieldLabel id="deadline-kind-label">Qué vence</FieldLabel>
        <ToggleGroup
          aria-labelledby="deadline-kind-label"
          value={[kind]}
          onValueChange={(next) => {
            // Tocar la opción activa la desmarcaría: siempre queda una elegida.
            if (next[0]) setKind(next[0] as TaxDeadlineKind);
          }}
          className="flex-wrap"
        >
          {TAX_DEADLINE_KINDS.map((option) => (
            <ToggleGroupItem key={option} value={option}>
              {TAX_DEADLINE_KIND_LABEL[option]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </Field>

      {kind === 'Other' && (
        <Field data-invalid={touched && titleError ? true : undefined}>
          <FieldLabel htmlFor="deadline-title">Nombre</FieldLabel>
          <Input
            id="deadline-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={TAX_DEADLINE_TITLE_MAX}
            placeholder="Por ejemplo, recategorización"
            autoComplete="off"
            aria-invalid={touched && titleError !== null}
          />
          {touched && titleError && <FieldError>{titleError}</FieldError>}
        </Field>
      )}

      <Field>
        <FieldLabel id="deadline-recurrence-label">Cada cuánto</FieldLabel>
        <ToggleGroup
          aria-labelledby="deadline-recurrence-label"
          value={[recurrence]}
          onValueChange={(next) => {
            if (next[0]) setRecurrence(next[0] as TaxDeadlineRecurrence);
          }}
          className="flex-wrap"
        >
          {TAX_DEADLINE_RECURRENCES.map((option) => (
            <ToggleGroupItem key={option} value={option}>
              {TAX_DEADLINE_RECURRENCE_LABEL[option]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </Field>

      <div className="flex flex-wrap items-start gap-4">
        {recurrence !== 'Once' && (
          <Field className="w-28">
            <FieldLabel htmlFor="deadline-day">Día del mes</FieldLabel>
            <NumberInput
              id="deadline-day"
              min={1}
              max={31}
              value={dayOfMonth}
              onValueChange={setDayOfMonth}
            />
          </Field>
        )}
        {recurrence === 'Yearly' && (
          <Field className="w-44">
            <FieldLabel htmlFor="deadline-month">Mes</FieldLabel>
            <NativeSelect
              id="deadline-month"
              className="w-full"
              value={String(month)}
              onChange={(event) => setMonth(Number(event.target.value))}
            >
              {MONTH_NAMES.map((name, i) => (
                <NativeSelectOption key={name} value={String(i + 1)}>
                  {name.charAt(0).toUpperCase() + name.slice(1)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
        )}
        {recurrence === 'Once' && (
          <Field
            className="w-48"
            data-invalid={touched && (pastOnce || !onceDate) ? true : undefined}
          >
            <FieldLabel htmlFor="deadline-once">Fecha</FieldLabel>
            <Input
              id="deadline-once"
              type="date"
              min={today}
              value={onceDate}
              onChange={(event) => setOnceDate(event.target.value)}
              aria-invalid={touched && (pastOnce || !onceDate)}
            />
          </Field>
        )}
        <Field className="w-40">
          <FieldLabel htmlFor="deadline-notice">Avisar con (días)</FieldLabel>
          <NumberInput
            id="deadline-notice"
            min={0}
            max={TAX_DEADLINE_MAX_NOTICE_DAYS}
            value={noticeDays}
            onValueChange={setNoticeDays}
          />
        </Field>
      </div>

      {touched && error && !titleError ? (
        <FieldError>{error}</FieldError>
      ) : touched && pastOnce ? (
        <FieldError>La fecha no puede ser anterior a hoy.</FieldError>
      ) : (
        <FieldDescription>
          {recurrence === 'Once'
            ? 'Arranca a contar desde hoy: no se cargan vencimientos para atrás.'
            : 'Si el mes tiene menos días, cae el último día del mes. Arranca a contar desde hoy.'}
        </FieldDescription>
      )}

      <div
        aria-live="polite"
        className="border-input-border flex flex-col gap-1 rounded-lg border border-dashed p-3"
      >
        <span className="text-body-sm text-muted-foreground">Próximos vencimientos</span>
        <strong className="text-body text-foreground font-semibold tabular-nums">
          {error && !titleError ? '—' : previewLabel(nextDates)}
        </strong>
      </div>

      {template && (
        <Dialog
          open={removing}
          onOpenChange={(open) => !removePending && !open && setRemoving(false)}
        >
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>¿Borrar {taxDeadlineName(template)}?</DialogTitle>
              <DialogDescription>
                Deja de repetirse y se van sus pendientes de hoy en adelante. Lo presentado, lo
                pagado y lo vencido queda en la lista.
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
                loadingText="Borrando…"
              >
                Borrar vencimiento
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </FormShell>
  );
}

interface TaxDeadlineDrawerProps extends Omit<TaxDeadlineFormProps, 'taxEntity' | 'template'> {
  open: boolean;
  /** El CUIT; queda puesto al cerrar para que la animación de salida no quede vacía. */
  taxEntity: FarmTaxEntity | null;
  template: TaxDeadlineTemplate | null;
}

/** Alta, corrección o baja de un vencimiento que se repite: la hacen el productor dueño o el contador. */
export default function TaxDeadlineDrawer({
  open,
  taxEntity,
  template,
  ...props
}: TaxDeadlineDrawerProps) {
  return (
    <FormDrawer open={open} onClose={props.onClose}>
      {taxEntity && (
        <TaxDeadlineForm
          key={template?.id ?? 'new'}
          taxEntity={taxEntity}
          template={template}
          {...props}
        />
      )}
    </FormDrawer>
  );
}

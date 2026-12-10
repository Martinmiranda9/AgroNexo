'use client';

import { useState } from 'react';
import { recordTaxStatusAction } from '@/core/actions/tax-status.action';
import {
  RENSPA_STATUSES,
  RENSPA_STATUS_LABEL,
  SISA_STATUSES,
  SISA_STATUS_LABEL,
  TAX_ALERT_REASON_TEXT,
  TAX_LIGHT_LABEL,
  evaluateTaxStatus,
  type FarmTaxEntity,
  type RenspaStatus,
  type SisaStatus,
  type TaxStatusSummary,
} from '@/core/models/tax-entity.model';
import { Badge, BadgeDot } from '@/ui/components/Badge';
import { Checkbox } from '@/ui/components/Checkbox';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/ui/components/Field';
import { Input } from '@/ui/components/Input';
import { ToggleGroup, ToggleGroupItem } from '@/ui/components/ToggleGroup';
import { todayIso } from '../../lib/dashboard-view';
import { TAX_LIGHT_BADGE, daysBetween } from '../../lib/tax-view';
import FormDrawer, { FormShell, failureCopy } from '../dashboard/FormDrawer';

interface TaxStatusFormProps {
  farmId: string;
  taxEntity: FarmTaxEntity;
  onClose: () => void;
  onSaved: (status: TaxStatusSummary) => void;
}

function TaxStatusForm({ farmId, taxEntity, onClose, onSaved }: TaxStatusFormProps) {
  const latest = taxEntity.status.latest;
  const today = todayIso();
  // Se arranca de la consulta vigente (lo habitual es que no cambie), pero el domicilio se vuelve a confirmar.
  const [checkedOn, setCheckedOn] = useState(today);
  const [sisaStatus, setSisaStatus] = useState<SisaStatus>(latest?.sisaStatus ?? 'State1');
  const [renspaStatus, setRenspaStatus] = useState<RenspaStatus>(latest?.renspaStatus ?? 'Current');
  const [addressChecked, setAddressChecked] = useState(false);
  const [touched, setTouched] = useState(false);

  const dateError = !checkedOn
    ? 'Elegí la fecha de consulta.'
    : checkedOn > today
      ? 'La fecha de consulta no puede ser posterior a hoy.'
      : null;
  const showDateError = touched && dateError !== null;

  const preview = evaluateTaxStatus(
    { sisaStatus, renspaStatus, electronicAddressChecked: addressChecked },
    checkedOn && !dateError ? daysBetween(checkedOn, today) : 0
  );

  const submit = async () => {
    const outcome = await recordTaxStatusAction(farmId, taxEntity.id, {
      sisaStatus,
      renspaStatus,
      electronicAddressChecked: addressChecked,
      checkedOn,
    });
    if (outcome.status === 'ok') {
      onSaved(outcome.data);
      return null;
    }
    return failureCopy(outcome);
  };

  return (
    <FormShell
      onClose={onClose}
      title="Cargar consulta"
      description={`Lo que viste en el SISA, el RENSPA y el domicilio fiscal electrónico del CUIT ${taxEntity.formattedCuit}.`}
      submitLabel="Guardar consulta"
      pendingLabel="Guardando…"
      validate={() => {
        setTouched(true);
        return !dateError;
      }}
      onSubmit={submit}
    >
      <Field data-invalid={showDateError ? true : undefined}>
        <FieldLabel htmlFor="tax-checked-on">Fecha de consulta</FieldLabel>
        <Input
          id="tax-checked-on"
          type="date"
          className="max-w-52"
          value={checkedOn}
          max={today}
          onChange={(event) => setCheckedOn(event.target.value)}
          aria-invalid={showDateError}
        />
        {showDateError ? (
          <FieldError>{dateError}</FieldError>
        ) : (
          <FieldDescription>El día que lo miraste, no puede ser posterior a hoy.</FieldDescription>
        )}
      </Field>

      <Field>
        <FieldLabel id="tax-sisa-label">Estado en el SISA</FieldLabel>
        <ToggleGroup
          aria-labelledby="tax-sisa-label"
          value={[sisaStatus]}
          onValueChange={(next) => {
            // Tocar la opción activa la desmarcaría: siempre queda una elegida.
            if (next[0]) setSisaStatus(next[0] as SisaStatus);
          }}
          className="flex-wrap"
        >
          {SISA_STATUSES.map((option) => (
            <ToggleGroupItem key={option} value={option}>
              {SISA_STATUS_LABEL[option]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </Field>

      <Field>
        <FieldLabel id="tax-renspa-label">RENSPA</FieldLabel>
        <ToggleGroup
          aria-labelledby="tax-renspa-label"
          value={[renspaStatus]}
          onValueChange={(next) => {
            if (next[0]) setRenspaStatus(next[0] as RenspaStatus);
          }}
          className="flex-wrap"
        >
          {RENSPA_STATUSES.map((option) => (
            <ToggleGroupItem key={option} value={option}>
              {RENSPA_STATUS_LABEL[option]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </Field>

      <Field orientation="horizontal">
        <Checkbox
          id="tax-address-checked"
          checked={addressChecked}
          onCheckedChange={(checked) => setAddressChecked(checked === true)}
        />
        <FieldLabel htmlFor="tax-address-checked">
          Revisé el domicilio fiscal electrónico
        </FieldLabel>
      </Field>

      <div
        aria-live="polite"
        className="border-input-border flex flex-col gap-2 rounded-lg border border-dashed p-3"
      >
        <span className="text-body-sm text-muted-foreground">Con esta consulta, el CUIT queda</span>
        <Badge variant={TAX_LIGHT_BADGE[preview.light]}>
          <BadgeDot />
          {TAX_LIGHT_LABEL[preview.light]}
        </Badge>
        {preview.reasons.length > 0 && (
          <ul className="text-body-sm text-foreground flex flex-col gap-1">
            {preview.reasons.map((reason) => (
              <li key={reason}>{TAX_ALERT_REASON_TEXT[reason]}</li>
            ))}
          </ul>
        )}
      </div>
    </FormShell>
  );
}

interface TaxStatusDrawerProps extends Omit<TaxStatusFormProps, 'taxEntity'> {
  open: boolean;
  /** El CUIT al que se le carga la consulta; queda puesto al cerrar para que la animación no quede vacía. */
  taxEntity: FarmTaxEntity | null;
}

/** Carga de una consulta del estado fiscal: la hacen el productor dueño o el contador del equipo. */
export default function TaxStatusDrawer({ open, taxEntity, ...props }: TaxStatusDrawerProps) {
  return (
    <FormDrawer open={open} onClose={props.onClose}>
      {taxEntity && <TaxStatusForm taxEntity={taxEntity} {...props} />}
    </FormDrawer>
  );
}

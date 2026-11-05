'use client';

import { useState } from 'react';
import { MdAdd, MdOutlineDelete, MdOutlineInfo } from 'react-icons/md';
import { createWorkOrderAction, updateWorkOrderAction } from '@/core/actions/work-order.action';
import {
  ACTIVITY_NOTES_MAX,
  ACTIVITY_TITLE_MAX,
  type FarmActivity,
  type FarmActivityType,
  type Lot,
} from '@/core/models/farm-dashboard.model';
import type { Workspace } from '@/core/models/farm.model';
import {
  ASSIGNEE_NAME_MAX,
  PRODUCT_NAME_MAX,
  WORK_ORDER_INPUTS_MAX,
  type FarmInputType,
  type InputDoseUnit,
} from '@/core/models/work-order.model';
import { Alert, AlertDescription } from '@/ui/components/Alert';
import { Button } from '@/ui/components/Button';
import { Field, FieldError, FieldLabel } from '@/ui/components/Field';
import { Input } from '@/ui/components/Input';
import { NativeSelect, NativeSelectOption } from '@/ui/components/NativeSelect';
import { NumberInput } from '@/ui/components/NumberInput';
import { SegmentedControl } from '@/ui/components/SegmentedControl';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/ui/components/Table';
import { Textarea } from '@/ui/components/Textarea';
import { ToggleGroup, ToggleGroupItem } from '@/ui/components/ToggleGroup';
import { ACTIVITY_TYPE_LABEL, todayIso } from '../../lib/dashboard-view';
import {
  DOSE_UNIT_LABEL,
  DOSE_UNIT_OPTIONS,
  INPUT_TYPE_LABEL,
  INPUT_TYPE_OPTIONS,
  ORDER_TYPE_OPTIONS,
  inputTotal,
  memberOptionLabel,
  totalLabel,
  type WorkOrderPrefill,
} from '../../lib/work-order-view';
import FormDrawer, { FormShell, failureCopy } from '../dashboard/FormDrawer';

const NO_LOT = '';
const NO_MEMBER = '';

type AssigneeKind = 'team' | 'external';

interface InputRow {
  key: number;
  productName: string;
  type: FarmInputType;
  dose: number;
  doseUnit: InputDoseUnit;
}

interface WorkOrderFormProps {
  farmId: string;
  workspace: Workspace;
  lots: Lot[];
  campaignId: string | null;
  /** Corregir una orden que ya existe; sin ella, es un alta. */
  order?: FarmActivity | null;
  /** Alta prellenada desde el plan de la campaña. */
  prefill?: WorkOrderPrefill | null;
  onClose: () => void;
  onSaved: (order: FarmActivity, created: boolean) => void;
}

let nextKey = 1;
const emptyRow = (): InputRow => ({
  key: nextKey++,
  productName: '',
  type: 'Herbicide',
  dose: NaN,
  doseUnit: 'LitersPerHectare',
});

function WorkOrderForm({
  farmId,
  workspace,
  lots,
  campaignId,
  order,
  prefill,
  onClose,
  onSaved,
}: WorkOrderFormProps) {
  const source = order ?? null;
  const [type, setType] = useState<FarmActivityType>(source?.type ?? prefill?.type ?? 'Spraying');
  const [title, setTitle] = useState(source?.title ?? prefill?.title ?? '');
  const [lotId, setLotId] = useState(source?.lot?.id ?? prefill?.lotId ?? NO_LOT);
  const [plannedDate, setPlannedDate] = useState(
    source?.plannedDate ?? prefill?.plannedDate ?? todayIso()
  );
  const [assigneeKind, setAssigneeKind] = useState<AssigneeKind>(
    source?.assignee?.isExternal ? 'external' : 'team'
  );
  const [memberId, setMemberId] = useState(source?.assignee?.memberId ?? NO_MEMBER);
  const [externalName, setExternalName] = useState(
    source?.assignee?.isExternal ? source.assignee.name : ''
  );
  const [rows, setRows] = useState<InputRow[]>(() =>
    (source?.inputs ?? prefill?.inputs ?? []).map((i) => ({
      key: nextKey++,
      productName: i.productName,
      type: i.type,
      dose: i.dose,
      doseUnit: i.doseUnit,
    }))
  );
  const [notes, setNotes] = useState(source?.notes ?? '');
  const [touched, setTouched] = useState(false);

  const lot = lots.find((l) => l.id === lotId) ?? null;
  const titleError = title.trim() ? null : 'Escribí qué hay que hacer.';
  const dateError = plannedDate ? null : 'Elegí para cuándo es.';
  const rowError = (row: InputRow) =>
    !row.productName.trim()
      ? 'Escribí el producto.'
      : !(Number.isFinite(row.dose) && row.dose > 0)
        ? 'La dosis tiene que ser mayor a cero.'
        : null;
  const rowsInvalid = rows.some((row) => rowError(row) !== null);

  const updateRow = (key: number, patch: Partial<InputRow>) =>
    setRows((current) => current.map((row) => (row.key === key ? { ...row, ...patch } : row)));

  const submit = async () => {
    const input = {
      type,
      title,
      notes: notes || null,
      // La fecha de la actividad acompaña a la planificada: con ella el backend elige la campaña.
      date: source?.date ?? plannedDate,
      status: source?.status ?? ('Planned' as const),
      lotId: lot?.id ?? null,
      campaignId: source?.campaignId ?? campaignId,
      plannedDate,
      assigneeMemberId: assigneeKind === 'team' && memberId ? memberId : null,
      assigneeName: assigneeKind === 'external' ? externalName : null,
      visibility: 'General' as const,
      inputs: rows.map((row) => ({
        productName: row.productName,
        type: row.type,
        dose: row.dose,
        doseUnit: row.doseUnit,
      })),
    };
    const outcome = source
      ? await updateWorkOrderAction(farmId, source.id, input)
      : await createWorkOrderAction(farmId, input);
    if (outcome.status === 'ok') {
      onSaved(outcome.data, !source);
      return null;
    }
    return failureCopy(outcome);
  };

  return (
    <FormShell
      onClose={onClose}
      title={source ? 'Editar orden' : 'Nueva orden'}
      description={`Qué hay que hacer, dónde, con qué y para cuándo · ${workspace.name}`}
      submitLabel={source ? 'Guardar cambios' : 'Crear orden'}
      pendingLabel="Guardando…"
      validate={() => {
        setTouched(true);
        return !titleError && !dateError && !rowsInvalid;
      }}
      onSubmit={submit}
    >
      {prefill && !source && (
        <Alert>
          <MdOutlineInfo aria-hidden />
          <AlertDescription>
            Cargada desde el plan de la campaña: cultivo, variedad, densidad y fecha del lote. Podés
            cambiar cualquier dato.
          </AlertDescription>
        </Alert>
      )}

      <Field>
        <FieldLabel id="order-type-label">Labor</FieldLabel>
        <ToggleGroup
          aria-labelledby="order-type-label"
          spacing={2}
          value={[type]}
          onValueChange={(next) => {
            if (next[0]) setType(next[0] as FarmActivityType);
          }}
          className="flex-wrap"
        >
          {ORDER_TYPE_OPTIONS.map((option) => (
            <ToggleGroupItem key={option} value={option} size="sm">
              {ACTIVITY_TYPE_LABEL[option]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </Field>

      <Field data-invalid={touched && titleError ? true : undefined}>
        <FieldLabel htmlFor="order-title">Título</FieldLabel>
        <Input
          id="order-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Pulverización barbecho"
          maxLength={ACTIVITY_TITLE_MAX}
          autoComplete="off"
          aria-invalid={touched && titleError !== null}
        />
        {touched && titleError && <FieldError>{titleError}</FieldError>}
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="order-lot">Lote</FieldLabel>
          <NativeSelect id="order-lot" value={lotId} onChange={(e) => setLotId(e.target.value)}>
            <NativeSelectOption value={NO_LOT}>Todo el campo</NativeSelectOption>
            {lots.map((l) => (
              <NativeSelectOption key={l.id} value={l.id}>
                {l.name} · {l.hectares} ha
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <Field data-invalid={touched && dateError ? true : undefined}>
          <FieldLabel htmlFor="order-planned">Para el</FieldLabel>
          <Input
            id="order-planned"
            type="date"
            value={plannedDate}
            onChange={(event) => setPlannedDate(event.target.value)}
            aria-invalid={touched && dateError !== null}
          />
          {touched && dateError && <FieldError>{dateError}</FieldError>}
        </Field>
      </div>

      <Field>
        <FieldLabel id="order-assignee-label">Responsable</FieldLabel>
        <SegmentedControl
          label="Responsable"
          className="max-w-sm"
          value={assigneeKind}
          onValueChange={(value) => setAssigneeKind(value as AssigneeKind)}
          options={[
            { value: 'team', label: 'Del equipo' },
            { value: 'external', label: 'De afuera (contratista)' },
          ]}
        />
        {assigneeKind === 'team' ? (
          <NativeSelect
            aria-label="Profesional del equipo"
            value={memberId}
            onChange={(event) => setMemberId(event.target.value)}
          >
            <NativeSelectOption value={NO_MEMBER}>Sin asignar</NativeSelectOption>
            {workspace.members.map((member) => (
              <NativeSelectOption key={member.id} value={member.id}>
                {memberOptionLabel(member)}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        ) : (
          <Input
            aria-label="Nombre del contratista"
            value={externalName}
            onChange={(event) => setExternalName(event.target.value)}
            placeholder="Pulverizaciones Don Pedro"
            maxLength={ASSIGNEE_NAME_MAX}
            autoComplete="off"
          />
        )}
      </Field>

      <section aria-labelledby="order-inputs-title" className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 id="order-inputs-title" className="text-body-sm text-foreground font-medium">
            Insumos recomendados
          </h3>
          <span className="text-caption text-muted-foreground">
            {lot
              ? `Total sobre las ${lot.hectares} ha del lote`
              : 'Elegí un lote para ver los totales'}
          </span>
        </div>
        {rows.length > 0 && (
          <div className="border-border overflow-x-auto rounded-xl border">
            <Table density="compact">
              <TableHeader className="bg-surface-sunken">
                <TableRow className="hover:bg-transparent">
                  <TableHead>Producto</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Dosis</TableHead>
                  <TableHead>Unidad</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="w-10">
                    <span className="sr-only">Quitar</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row, index) => {
                  const error = touched ? rowError(row) : null;
                  const total =
                    lot && Number.isFinite(row.dose) && row.dose > 0
                      ? inputTotal(row.dose, row.doseUnit, lot.hectares)
                      : null;
                  return (
                    <TableRow key={row.key}>
                      <TableCell className="min-w-36">
                        <Input
                          aria-label={`Producto del insumo ${index + 1}`}
                          value={row.productName}
                          onChange={(e) => updateRow(row.key, { productName: e.target.value })}
                          maxLength={PRODUCT_NAME_MAX}
                          aria-invalid={error !== null}
                          autoComplete="off"
                        />
                        {error && <FieldError>{error}</FieldError>}
                      </TableCell>
                      <TableCell>
                        <NativeSelect
                          aria-label={`Tipo del insumo ${index + 1}`}
                          value={row.type}
                          onChange={(e) =>
                            updateRow(row.key, { type: e.target.value as FarmInputType })
                          }
                        >
                          {INPUT_TYPE_OPTIONS.map((option) => (
                            <NativeSelectOption key={option} value={option}>
                              {INPUT_TYPE_LABEL[option]}
                            </NativeSelectOption>
                          ))}
                        </NativeSelect>
                      </TableCell>
                      <TableCell className="min-w-24">
                        <NumberInput
                          aria-label={`Dosis del insumo ${index + 1}`}
                          min={0}
                          value={row.dose}
                          onValueChange={(dose) => updateRow(row.key, { dose })}
                        />
                      </TableCell>
                      <TableCell>
                        <NativeSelect
                          aria-label={`Unidad de la dosis del insumo ${index + 1}`}
                          value={row.doseUnit}
                          onChange={(e) =>
                            updateRow(row.key, { doseUnit: e.target.value as InputDoseUnit })
                          }
                        >
                          {DOSE_UNIT_OPTIONS.map((option) => (
                            <NativeSelectOption key={option} value={option}>
                              {DOSE_UNIT_LABEL[option]}
                            </NativeSelectOption>
                          ))}
                        </NativeSelect>
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap tabular-nums">
                        {total ? totalLabel(total.amount, total.unit) : '—'}
                      </TableCell>
                      <TableCell>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Quitar ${row.productName || `el insumo ${index + 1}`}`}
                          onClick={() =>
                            setRows((current) => current.filter((r) => r.key !== row.key))
                          }
                        >
                          <MdOutlineDelete aria-hidden />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="self-start"
          disabled={rows.length >= WORK_ORDER_INPUTS_MAX}
          onClick={() => setRows((current) => [...current, emptyRow()])}
        >
          <MdAdd data-icon="inline-start" aria-hidden />
          Agregar insumo
        </Button>
      </section>

      <Field>
        <FieldLabel htmlFor="order-notes">Notas (opcional)</FieldLabel>
        <Textarea
          id="order-notes"
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          placeholder="Condiciones de aplicación, pastillas, observaciones del lote…"
          maxLength={ACTIVITY_NOTES_MAX}
          rows={2}
        />
      </Field>
    </FormShell>
  );
}

interface WorkOrderDrawerProps extends WorkOrderFormProps {
  open: boolean;
}

/** Alta o corrección de una orden de trabajo: la crean el productor y el agrónomo del equipo. */
export default function WorkOrderDrawer({ open, ...props }: WorkOrderDrawerProps) {
  return (
    <FormDrawer open={open} onClose={props.onClose}>
      <WorkOrderForm {...props} />
    </FormDrawer>
  );
}

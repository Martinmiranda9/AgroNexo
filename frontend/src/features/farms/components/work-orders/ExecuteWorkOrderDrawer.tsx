'use client';

import { useState } from 'react';
import { MdOutlineInfo } from 'react-icons/md';
import { executeWorkOrderAction } from '@/core/actions/work-order.action';
import { ACTIVITY_NOTES_MAX, type FarmActivity } from '@/core/models/farm-dashboard.model';
import { Alert, AlertDescription } from '@/ui/components/Alert';
import { Badge } from '@/ui/components/Badge';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/ui/components/Field';
import { Input } from '@/ui/components/Input';
import { NumberInput } from '@/ui/components/NumberInput';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/ui/components/Table';
import { Textarea } from '@/ui/components/Textarea';
import { todayIso } from '../../lib/dashboard-view';
import {
  DEVIATION_THRESHOLD,
  DOSE_UNIT_LABEL,
  deviationLabel,
  doseDeviation,
  doseLabel,
} from '../../lib/work-order-view';
import FormDrawer, { FormShell, failureCopy } from '../dashboard/FormDrawer';

interface ExecuteFormProps {
  farmId: string;
  order: FarmActivity;
  onClose: () => void;
  onExecuted: (order: FarmActivity) => void;
}

function ExecuteForm({ farmId, order, onClose, onExecuted }: ExecuteFormProps) {
  const [executedOn, setExecutedOn] = useState(todayIso());
  const [hectares, setHectares] = useState<number>(
    order.hectaresWorked ?? order.lot?.hectares ?? NaN
  );
  // Arranca con lo recomendado: quien ejecuta corrige solo lo que cambió.
  const [doses, setDoses] = useState<Record<string, number>>(() =>
    Object.fromEntries(order.inputs.map((i) => [i.id, i.dose]))
  );
  const [note, setNote] = useState('');
  const [touched, setTouched] = useState(false);

  const dateError = executedOn ? null : 'Elegí la fecha en que se hizo.';
  const hectaresError =
    Number.isFinite(hectares) && hectares <= 0
      ? 'Las hectáreas tienen que ser mayores a cero.'
      : null;
  const doseError = order.inputs.some((i) => !(doses[i.id] > 0));

  const submit = async () => {
    const outcome = await executeWorkOrderAction(farmId, order.id, {
      executedOn,
      executedHectares: Number.isFinite(hectares) ? hectares : null,
      note: note || null,
      appliedInputs: order.inputs.map((i) => ({ inputId: i.id, appliedDose: doses[i.id] })),
    });
    if (outcome.status === 'ok') {
      onExecuted(outcome.data);
      return null;
    }
    return failureCopy(outcome);
  };

  return (
    <FormShell
      onClose={onClose}
      title="Cargar lo ejecutado"
      description={[order.title, order.lot && `${order.lot.name} · ${order.lot.hectares} ha`]
        .filter(Boolean)
        .join(' · ')}
      submitLabel="Finalizar orden"
      pendingLabel="Guardando…"
      validate={() => {
        setTouched(true);
        return !dateError && !hectaresError && !doseError;
      }}
      onSubmit={submit}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field data-invalid={touched && dateError ? true : undefined}>
          <FieldLabel htmlFor="exec-date">Fecha en que se hizo</FieldLabel>
          <Input
            id="exec-date"
            type="date"
            value={executedOn}
            onChange={(event) => setExecutedOn(event.target.value)}
            aria-invalid={touched && dateError !== null}
          />
          {touched && dateError && <FieldError>{dateError}</FieldError>}
        </Field>
        <Field data-invalid={touched && hectaresError ? true : undefined}>
          <FieldLabel htmlFor="exec-hectares">Hectáreas hechas</FieldLabel>
          <NumberInput id="exec-hectares" min={0} value={hectares} onValueChange={setHectares} />
          {order.lot && (
            <FieldDescription>El lote tiene {order.lot.hectares} ha declaradas.</FieldDescription>
          )}
          {touched && hectaresError && <FieldError>{hectaresError}</FieldError>}
        </Field>
      </div>

      {order.inputs.length > 0 && (
        <section aria-labelledby="exec-inputs-title" className="flex flex-col gap-2">
          <h3 id="exec-inputs-title" className="text-body-sm text-foreground font-medium">
            Dosis aplicada
          </h3>
          <div className="border-border overflow-x-auto rounded-xl border">
            <Table density="compact">
              <TableHeader className="bg-surface-sunken">
                <TableRow className="hover:bg-transparent">
                  <TableHead>Producto</TableHead>
                  <TableHead>Recomendado</TableHead>
                  <TableHead>Aplicado</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {order.inputs.map((input) => {
                  const deviation = doseDeviation(input.dose, doses[input.id]);
                  return (
                    <TableRow key={input.id}>
                      <TableCell className="text-foreground font-medium">
                        {input.productName}
                      </TableCell>
                      <TableCell className="tabular-nums">
                        {doseLabel(input.dose, input.doseUnit)}
                      </TableCell>
                      <TableCell className="min-w-32">
                        <div className="flex flex-col gap-1">
                          <NumberInput
                            aria-label={`Aplicado de ${input.productName} en ${DOSE_UNIT_LABEL[input.doseUnit]}`}
                            min={0}
                            value={doses[input.id]}
                            onValueChange={(value) =>
                              setDoses((current) => ({ ...current, [input.id]: value }))
                            }
                          />
                          {deviation !== null && Math.abs(deviation) >= DEVIATION_THRESHOLD && (
                            <Badge variant="warning" className="self-start">
                              {deviationLabel(deviation)}
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
          <p className="text-caption text-muted-foreground">
            Se resalta cuando lo aplicado difiere un 10 % o más de lo recomendado.
          </p>
          {touched && doseError && <FieldError>Cargá la dosis aplicada de cada insumo.</FieldError>}
        </section>
      )}

      <Field>
        <FieldLabel htmlFor="exec-note">Nota (opcional)</FieldLabel>
        <Textarea
          id="exec-note"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          maxLength={ACTIVITY_NOTES_MAX}
          rows={3}
        />
      </Field>

      <Alert>
        <MdOutlineInfo aria-hidden />
        <AlertDescription>
          La orden pasa a Finalizada. Lo recomendado queda guardado aparte para comparar.
        </AlertDescription>
      </Alert>
    </FormShell>
  );
}

interface ExecuteWorkOrderDrawerProps extends Omit<ExecuteFormProps, 'order'> {
  order: FarmActivity | null;
}

/** Cierre de una orden con lo que realmente se hizo: el productor, quien la registró o su responsable. */
export default function ExecuteWorkOrderDrawer({ order, ...props }: ExecuteWorkOrderDrawerProps) {
  // Al cerrar se sigue mostrando la última orden, para que la animación de salida no quede vacía.
  const [shown, setShown] = useState(order);
  if (order && order !== shown) setShown(order);

  return (
    <FormDrawer open={order !== null} onClose={props.onClose}>
      {shown && <ExecuteForm order={shown} {...props} />}
    </FormDrawer>
  );
}

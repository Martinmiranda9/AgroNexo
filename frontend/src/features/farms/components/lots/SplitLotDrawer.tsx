'use client';

import { useMemo, useState } from 'react';
import { MdOutlineDelete, MdOutlineInfo } from 'react-icons/md';
import { splitLotAction } from '@/core/actions/split-lot.action';
import { LOT_NAME_MAX, type Lot } from '@/core/models/farm-dashboard.model';
import type { GeoPoint } from '@/core/models/farm.model';
import { Alert, AlertDescription } from '@/ui/components/Alert';
import { Button } from '@/ui/components/Button';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from '@/ui/components/Field';
import { Input } from '@/ui/components/Input';
import { NumberInput } from '@/ui/components/NumberInput';
import { toast } from '@/ui/components/Toaster';
import { numberLabel } from '../../lib/dashboard-view';
import {
  areaHectares,
  drawnLotShapes,
  openRing,
  roundHectares,
  splitByLine,
} from '../../lib/lot-geometry';
import { isValidHectares, lotNameIssues } from '../../lib/lot-names';
import FormDrawer, { FormShell, failureCopy } from '../dashboard/FormDrawer';
import LazyFieldMap from '../map/LazyFieldMap';

const PART_KEYS = ['A', 'B'] as const;

interface Part {
  name: string;
  hectares: number;
}

interface SplitLotFormProps {
  farmId: string;
  lot: Lot;
  /** Lotes del campo: los nombres nuevos no pueden repetir los de los demás. */
  lots: Lot[];
  perimeter: GeoPoint[];
  onClose: () => void;
  onSaved: (message: string) => void;
}

function SplitLotForm({ farmId, lot, lots, perimeter, onClose, onSaved }: SplitLotFormProps) {
  const corners = useMemo(() => openRing(lot.boundaryCoordinates), [lot.boundaryCoordinates]);
  const drawn = corners.length >= 3;
  const farmPerimeter = useMemo(() => openRing(perimeter), [perimeter]);

  const [line, setLine] = useState<GeoPoint[]>([]);
  const [parts, setParts] = useState<[Part, Part]>([
    { name: '', hectares: NaN },
    { name: '', hectares: NaN },
  ]);
  const [touched, setTouched] = useState(false);

  const [start, end] = line;
  const pieces = drawn && start && end ? splitByLine(corners, start, end) : null;

  // Con un corte nuevo se proponen las hectáreas de cada parte del dibujo.
  const changeLine = (points: GeoPoint[]) => {
    // Un tercer toque empieza una línea nueva.
    const next = points.length > 2 ? points.slice(-1) : points;
    setLine(next);
    const [a, b] = next;
    const cut = a && b ? splitByLine(corners, a, b) : null;
    if (cut)
      setParts(([one, other]) => [
        { ...one, hectares: roundHectares(areaHectares(cut[0])) },
        { ...other, hectares: roundHectares(areaHectares(cut[1])) },
      ]);
  };

  const updatePart = (index: 0 | 1, change: Partial<Part>) =>
    setParts((current) => {
      const next: [Part, Part] = [current[0], current[1]];
      next[index] = { ...next[index], ...change };
      return next;
    });

  const otherNames = lots.filter((other) => other.id !== lot.id).map((other) => other.name);
  const nameIssues = lotNameIssues(
    parts.map((part) => part.name),
    otherNames
  );
  const lineError = !drawn
    ? null
    : line.length < 2
      ? 'Trazá la línea de corte: tocá un punto afuera del lote y otro del otro lado.'
      : !pieces
        ? 'La línea tiene que cruzar el lote de lado a lado una sola vez. Mové los puntos o borrala.'
        : null;

  const otherShapes = useMemo(
    () => drawnLotShapes(lots.filter((other) => other.id !== lot.id)),
    [lots, lot.id]
  );
  const shapes = pieces
    ? [
        ...otherShapes,
        ...pieces.map((points, index) => ({
          id: `part-${PART_KEYS[index]}`,
          label: parts[index]?.name.trim() || `Parte ${PART_KEYS[index]}`,
          points,
          tone: 'selected' as const,
        })),
      ]
    : [...otherShapes, { id: lot.id, label: lot.name, points: corners }];

  const submit = async () => {
    const result = await splitLotAction(
      farmId,
      lot.id,
      parts.map((part, index) => ({
        name: part.name,
        hectares: part.hectares,
        boundaryCoordinates: pieces?.[index],
      }))
    );
    if (result.status !== 'ok') {
      const error = failureCopy(result);
      toast.error('No pudimos dividir el lote', { description: error });
      return error;
    }
    onSaved(`Dividiste ${lot.name} en ${parts[0].name.trim()} y ${parts[1].name.trim()}`);
    return null;
  };

  const total = parts.reduce(
    (sum, part) => sum + (isValidHectares(part.hectares) ? part.hectares : 0),
    0
  );

  return (
    <FormShell
      onClose={onClose}
      title={`Dividir ${lot.name}`}
      description={`${numberLabel(lot.hectares)} ha. Sale en dos lotes nuevos con su nombre y sus hectáreas.`}
      submitLabel="Dividir lote"
      pendingLabel="Dividiendo…"
      validate={() => {
        setTouched(true);
        return (
          !lineError &&
          nameIssues.every((issue) => issue === null) &&
          parts.every((part) => isValidHectares(part.hectares))
        );
      }}
      onSubmit={submit}
      aside={
        drawn && (
          <>
            <div className="flex flex-col gap-1">
              <FieldLabel>Línea de corte</FieldLabel>
              <FieldDescription>
                Tocá un punto afuera del lote y otro del otro lado. Para correr un punto,
                arrastralo.
              </FieldDescription>
            </div>
            <div className="min-h-0 flex-1">
              <LazyFieldMap
                size="fill"
                perimeter={farmPerimeter}
                shapes={shapes}
                highlightId={pieces ? undefined : lot.id}
                value={line}
                onChange={changeLine}
                aria-label={`Mapa para cortar ${lot.name}`}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <FieldDescription aria-live="polite">
                {pieces
                  ? 'Línea lista: el lote queda en dos partes.'
                  : `${line.length} de 2 puntos`}
              </FieldDescription>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={line.length === 0}
                onClick={() => setLine([])}
              >
                <MdOutlineDelete data-icon="inline-start" aria-hidden />
                Borrar línea
              </Button>
            </div>
            {touched && lineError && <FieldError>{lineError}</FieldError>}
          </>
        )
      }
    >
      <Alert variant="info">
        <MdOutlineInfo aria-hidden />
        <AlertDescription>
          {lot.name} deja de estar en la lista y en el mapa, pero conserva su cultivo y sus
          actividades. Los dos lotes nuevos arrancan sin cultivo: cargáselo en esta campaña o en la
          próxima.
        </AlertDescription>
      </Alert>

      {!drawn && (
        <FieldDescription>
          {lot.name} no está dibujado: se divide solo con el nombre y las hectáreas de cada parte.
        </FieldDescription>
      )}

      {parts.map((part, index) => {
        const key = PART_KEYS[index]!;
        const nameError = touched ? nameIssues[index] : null;
        const haError =
          touched && !isValidHectares(part.hectares) ? 'Cargá las hectáreas de esta parte.' : null;
        return (
          <FieldSet key={key}>
            <FieldLegend variant="label">Parte {key}</FieldLegend>
            <Field data-invalid={nameError ? true : undefined}>
              <FieldLabel htmlFor={`split-name-${key}`}>Nombre</FieldLabel>
              <Input
                id={`split-name-${key}`}
                value={part.name}
                maxLength={LOT_NAME_MAX}
                placeholder={index === 0 ? '4 Norte' : '4 Sur'}
                autoComplete="off"
                aria-invalid={nameError !== null}
                onChange={(event) => updatePart(index as 0 | 1, { name: event.target.value })}
              />
              {nameError && <FieldError>{nameError}</FieldError>}
            </Field>
            <Field data-invalid={haError ? true : undefined}>
              <FieldLabel htmlFor={`split-hectares-${key}`}>Hectáreas</FieldLabel>
              <NumberInput
                id={`split-hectares-${key}`}
                className="max-w-64"
                min={0}
                step={0.1}
                value={part.hectares}
                onValueChange={(hectares) => updatePart(index as 0 | 1, { hectares })}
              />
              {haError ? (
                <FieldError>{haError}</FieldError>
              ) : (
                pieces && (
                  <FieldDescription>
                    Del dibujo: {numberLabel(roundHectares(areaHectares(pieces[index]!)))} ha
                  </FieldDescription>
                )
              )}
            </Field>
          </FieldSet>
        );
      })}

      <FieldDescription>
        <span className="tabular-nums">{numberLabel(total)} ha</span> entre las dos partes.
      </FieldDescription>
    </FormShell>
  );
}

interface SplitLotDrawerProps extends Omit<SplitLotFormProps, 'lot'> {
  /** `null`: cerrado. */
  lot: Lot | null;
}

/**
 * M1.2 · Dividir un lote en dos (solo el productor dueño): con una línea de corte en el mapa si está dibujado, o solo
 * con nombre y hectáreas si no. El original queda inactivo con su historial.
 */
export default function SplitLotDrawer({ lot, ...props }: SplitLotDrawerProps) {
  // Mientras se cierra, el formulario sigue mostrando el último lote para que la animación no quede vacía.
  const [lastLot, setLastLot] = useState<Lot | null>(lot);
  if (lot && lot !== lastLot) setLastLot(lot);
  const shown = lot ?? lastLot;
  const drawn = (shown?.boundaryCoordinates.length ?? 0) > 0;

  return (
    <FormDrawer open={lot !== null} onClose={props.onClose} size={drawn ? 'full' : 'panel'}>
      {shown && <SplitLotForm lot={shown} {...props} />}
    </FormDrawer>
  );
}

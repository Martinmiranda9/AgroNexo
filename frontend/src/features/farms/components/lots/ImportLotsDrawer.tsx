'use client';

import { useMemo, useState, type ChangeEvent } from 'react';
import { MdErrorOutline } from 'react-icons/md';
import { importLotsAction } from '@/core/actions/import-lots.action';
import { LOT_IMPORT_MAX, LOT_NAME_MAX, type Lot } from '@/core/models/farm-dashboard.model';
import type { GeoPoint } from '@/core/models/farm.model';
import { Alert, AlertDescription } from '@/ui/components/Alert';
import { Badge } from '@/ui/components/Badge';
import { Checkbox } from '@/ui/components/Checkbox';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/ui/components/Field';
import { FileInput } from '@/ui/components/FileInput';
import { Input } from '@/ui/components/Input';
import { Item } from '@/ui/components/Item';
import { NumberInput } from '@/ui/components/NumberInput';
import { toast } from '@/ui/components/Toaster';
import { numberLabel } from '../../lib/dashboard-view';
import { drawnLotShapes, openRing } from '../../lib/lot-geometry';
import { readLotsFile, type ImportedShape, type ReadLotsFileResult } from '../../lib/lot-import';
import { lotCountLabel } from '../../lib/plan-view';
import { isValidHectares, lotNameIssues } from '../../lib/lot-names';
import FormDrawer, { FormShell, failureCopy } from '../dashboard/FormDrawer';
import DrawingMapPanel from '../map/DrawingMapPanel';

interface ImportRow {
  shape: ImportedShape;
  selected: boolean;
  name: string;
  hectares: number;
}

const FILE_ERRORS: Record<Exclude<ReadLotsFileResult['status'], 'ok'>, string> = {
  unsupported: 'El archivo tiene que ser .kmz o .kml.',
  empty: 'El archivo no tiene polígonos para importar. Probá con otro.',
  unreadable: 'No pudimos leer el archivo. Puede estar dañado; probá exportarlo de nuevo.',
};

interface ImportLotsFormProps {
  farmId: string;
  /** Perímetro del campo (anillo cerrado), de referencia en el mapa. */
  perimeter: GeoPoint[];
  /** Lotes del campo: sus nombres no se pueden repetir y los dibujados se ven en el mapa. */
  lots: Lot[];
  onClose: () => void;
  onSaved: (message: string) => void;
}

function ImportLotsForm({ farmId, perimeter, lots, onClose, onSaved }: ImportLotsFormProps) {
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const [touched, setTouched] = useState(false);

  const selected = rows.filter((row) => row.selected);
  const nameIssues = lotNameIssues(
    rows.map((row) => (row.selected ? row.name : '')),
    lots.map((lot) => lot.name)
  );
  const rowError = (row: ImportRow, index: number) => (row.selected ? nameIssues[index] : null);
  const hectaresError = (row: ImportRow) =>
    row.selected && !isValidHectares(row.hectares) ? 'Cargá las hectáreas del lote.' : null;

  const farmPerimeter = useMemo(() => openRing(perimeter), [perimeter]);
  const shapes = useMemo(
    () => [
      ...drawnLotShapes(lots),
      ...rows.map((row) => ({
        id: `import-${row.shape.number}`,
        label: String(row.shape.number),
        points: row.shape.corners,
        tone: row.selected ? ('selected' as const) : ('muted' as const),
      })),
    ],
    [lots, rows]
  );

  const readFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setReading(true);
    setFileError(null);
    setTouched(false);
    const result = await readLotsFile(file);
    setReading(false);
    if (result.status !== 'ok') {
      setRows([]);
      setFileError(FILE_ERRORS[result.status]);
      return;
    }
    setRows(
      result.shapes.map((shape) => ({
        shape,
        selected: !shape.crossed,
        name: shape.name.slice(0, LOT_NAME_MAX),
        hectares: shape.drawnHectares > 0 ? shape.drawnHectares : NaN,
      }))
    );
  };

  const update = (index: number, change: Partial<ImportRow>) =>
    setRows((current) => current.map((row, i) => (i === index ? { ...row, ...change } : row)));

  const selectable = rows.filter((row) => !row.shape.crossed);
  const allSelected = selectable.length > 0 && selected.length === selectable.length;
  const selectAll = (checked: boolean) =>
    setRows((current) =>
      current.map((row) => ({ ...row, selected: checked && !row.shape.crossed }))
    );

  const declaredHectares = selected.reduce(
    (sum, row) => sum + (isValidHectares(row.hectares) ? row.hectares : 0),
    0
  );

  const submit = async () => {
    const result = await importLotsAction(
      farmId,
      selected.map((row) => ({
        name: row.name,
        hectares: row.hectares,
        boundaryCoordinates: row.shape.corners,
      }))
    );
    if (result.status !== 'ok') {
      const error = failureCopy(result);
      toast.error('No pudimos importar los lotes', { description: error });
      return error;
    }
    onSaved(`Importaste ${lotCountLabel(result.data.length)}`);
    return null;
  };

  return (
    <FormShell
      onClose={onClose}
      title="Importar lotes"
      description="Subí el KMZ o KML con los lotes. Elegí qué polígonos importar y confirmá el nombre y las hectáreas de cada uno."
      submitLabel={selected.length > 0 ? `Importar ${lotCountLabel(selected.length)}` : 'Importar'}
      pendingLabel="Importando…"
      validate={() => {
        setTouched(true);
        if (selected.length === 0) {
          setFileError(
            rows.length === 0
              ? 'Elegí un archivo .kmz o .kml para seguir.'
              : 'Elegí al menos un polígono para importar.'
          );
          return false;
        }
        if (selected.length > LOT_IMPORT_MAX) {
          setFileError(`Se pueden importar hasta ${LOT_IMPORT_MAX} lotes por vez.`);
          return false;
        }
        setFileError(null);
        return rows.every((row, index) => !rowError(row, index) && !hectaresError(row));
      }}
      onSubmit={submit}
      aside={
        <DrawingMapPanel
          label="Vista previa"
          perimeter={farmPerimeter}
          shapes={shapes}
          value={[]}
          focus={null}
          aria-label="Mapa con los polígonos del archivo"
        />
      }
    >
      <FileInput
        accept=".kmz,.kml"
        label="Elegí el archivo .kmz o .kml"
        helperText="Como los que exporta Google Earth"
        onChange={readFile}
        disabled={reading}
      />

      {fileError && (
        <Alert variant="destructive" role="alert">
          <MdErrorOutline aria-hidden />
          <AlertDescription>{fileError}</AlertDescription>
        </Alert>
      )}

      {rows.length > 0 && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Field orientation="horizontal" className="w-auto">
              <Checkbox
                id="import-select-all"
                checked={allSelected}
                indeterminate={selected.length > 0 && !allSelected}
                onCheckedChange={(checked) => selectAll(checked)}
              />
              <FieldLabel htmlFor="import-select-all">
                {selected.length} de {rows.length} elegidos
              </FieldLabel>
            </Field>
            <FieldDescription className="tabular-nums">
              {numberLabel(declaredHectares)} ha declaradas
            </FieldDescription>
          </div>
          <FieldDescription>
            Las hectáreas vienen del dibujo: corregilas si hace falta. Son las que valen para el
            lote.
          </FieldDescription>

          <ul aria-label="Polígonos del archivo" className="flex flex-col gap-2">
            {rows.map((row, index) => {
              const nameError = touched ? rowError(row, index) : null;
              const haError = touched ? hectaresError(row) : null;
              const number = row.shape.number;
              return (
                <li key={number}>
                  <Item variant="outline" className="items-start gap-3 p-3">
                    <Checkbox
                      checked={row.selected}
                      disabled={row.shape.crossed}
                      onCheckedChange={(checked) => update(index, { selected: checked })}
                      aria-label={`Importar el polígono ${number}`}
                    />
                    <Badge variant="secondary" className="tabular-nums">
                      {number}
                    </Badge>
                    <div className="grid min-w-0 flex-1 gap-3 sm:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
                      <Field data-invalid={nameError ? true : undefined}>
                        <FieldLabel htmlFor={`import-name-${number}`}>Nombre</FieldLabel>
                        <Input
                          id={`import-name-${number}`}
                          value={row.name}
                          maxLength={LOT_NAME_MAX}
                          disabled={!row.selected}
                          aria-invalid={nameError !== null}
                          onChange={(event) => update(index, { name: event.target.value })}
                        />
                        {nameError && <FieldError>{nameError}</FieldError>}
                      </Field>
                      <Field data-invalid={haError ? true : undefined}>
                        <FieldLabel htmlFor={`import-hectares-${number}`}>Hectáreas</FieldLabel>
                        <NumberInput
                          id={`import-hectares-${number}`}
                          min={0}
                          step={0.1}
                          value={row.hectares}
                          disabled={!row.selected}
                          onValueChange={(hectares) => update(index, { hectares })}
                        />
                        {haError && <FieldError>{haError}</FieldError>}
                      </Field>
                      {row.shape.crossed && (
                        <FieldError className="sm:col-span-2">
                          El borde se cruza consigo mismo: este polígono no se puede importar.
                        </FieldError>
                      )}
                    </div>
                  </Item>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </FormShell>
  );
}

interface ImportLotsDrawerProps extends Omit<ImportLotsFormProps, 'onClose'> {
  open: boolean;
  onClose: () => void;
}

/**
 * M1.1 · Importar lotes desde un KMZ/KML: el archivo se lee en el navegador, se ven los polígonos en el mapa, se eligen
 * cuáles importar y se confirman nombre y hectáreas (propuestas con la superficie del dibujo). Lo usan el productor
 * dueño y el agrónomo del equipo.
 */
export default function ImportLotsDrawer({ open, onClose, ...props }: ImportLotsDrawerProps) {
  return (
    <FormDrawer open={open} onClose={onClose} size="full">
      <ImportLotsForm onClose={onClose} {...props} />
    </FormDrawer>
  );
}

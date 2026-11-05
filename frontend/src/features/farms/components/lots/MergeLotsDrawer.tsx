'use client';

import { useMemo, useState } from 'react';
import { MdOutlineInfo } from 'react-icons/md';
import { mergeLotsAction } from '@/core/actions/merge-lots.action';
import { LOT_NAME_MAX, type Lot } from '@/core/models/farm-dashboard.model';
import type { GeoPoint } from '@/core/models/farm.model';
import { Alert, AlertDescription } from '@/ui/components/Alert';
import { CheckboxCard } from '@/ui/components/Checkbox';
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
import { drawnLotShapes, openRing, roundHectares } from '../../lib/lot-geometry';
import { isValidHectares, lotNameIssues } from '../../lib/lot-names';
import FormDrawer, { FormShell, failureCopy } from '../dashboard/FormDrawer';
import DrawingMapPanel from '../map/DrawingMapPanel';

/** Se unifican al menos 2 lotes. */
const MIN_LOTS = 2;

interface MergeLotsFormProps {
  farmId: string;
  lots: Lot[];
  perimeter: GeoPoint[];
  onClose: () => void;
  onSaved: (message: string) => void;
}

function MergeLotsForm({ farmId, lots, perimeter, onClose, onSaved }: MergeLotsFormProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [name, setName] = useState('');
  const [hectares, setHectares] = useState<number>(NaN);
  // Mientras no se toquen, las hectáreas siguen la suma de los lotes elegidos.
  const [hectaresEdited, setHectaresEdited] = useState(false);
  const [touched, setTouched] = useState(false);

  const selected = lots.filter((lot) => selectedIds.includes(lot.id));
  const sum = roundHectares(selected.reduce((total, lot) => total + lot.hectares, 0));

  const toggle = (lotId: string, checked: boolean) => {
    const next = checked
      ? [...selectedIds, lotId]
      : selectedIds.filter((selectedId) => selectedId !== lotId);
    setSelectedIds(next);
    if (!hectaresEdited) {
      const total = lots
        .filter((lot) => next.includes(lot.id))
        .reduce((acc, lot) => acc + lot.hectares, 0);
      setHectares(total > 0 ? roundHectares(total) : NaN);
    }
  };

  // El nombre nuevo puede ser el de uno de los lotes que se unifican: esos dejan de estar activos.
  const [nameIssue] = lotNameIssues(
    [name],
    lots.filter((lot) => !selectedIds.includes(lot.id)).map((lot) => lot.name)
  );
  const selectionError =
    selected.length < MIN_LOTS ? 'Elegí al menos 2 lotes para unificar.' : null;
  const hectaresError = isValidHectares(hectares) ? null : 'Cargá las hectáreas del lote.';

  const farmPerimeter = useMemo(() => openRing(perimeter), [perimeter]);
  const shapes = useMemo(
    () =>
      drawnLotShapes(lots).map((shape) => ({
        ...shape,
        tone: selectedIds.includes(shape.id) ? ('selected' as const) : undefined,
      })),
    [lots, selectedIds]
  );

  const mergedNames = selected.map((lot) => lot.name).join(', ');

  const submit = async () => {
    const result = await mergeLotsAction(farmId, { lotIds: selectedIds, name, hectares });
    if (result.status !== 'ok') {
      const error = failureCopy(result);
      toast.error('No pudimos unificar los lotes', { description: error });
      return error;
    }
    onSaved(`Unificaste ${selected.length} lotes en ${result.data.name}`);
    return null;
  };

  return (
    <FormShell
      onClose={onClose}
      title="Unificar lotes"
      description="Elegí dos o más lotes vecinos para juntarlos en uno nuevo."
      submitLabel={
        selected.length >= MIN_LOTS ? `Unificar ${selected.length} lotes` : 'Unificar lotes'
      }
      pendingLabel="Unificando…"
      validate={() => {
        setTouched(true);
        return !selectionError && !nameIssue && !hectaresError;
      }}
      onSubmit={submit}
      aside={
        <DrawingMapPanel
          label="Lotes elegidos"
          perimeter={farmPerimeter}
          shapes={shapes}
          value={[]}
          focus={null}
          aria-label="Mapa con los lotes a unificar"
        />
      }
    >
      <FieldSet>
        <FieldLegend variant="label">Lotes a unificar</FieldLegend>
        {lots.map((lot) => (
          <CheckboxCard
            key={lot.id}
            title={lot.name}
            description={`${numberLabel(lot.hectares)} ha`}
            checked={selectedIds.includes(lot.id)}
            onCheckedChange={(checked) => toggle(lot.id, checked)}
          />
        ))}
        <FieldDescription>
          Si los lotes están dibujados tienen que tocarse; si alguno no tiene dibujo, el lote nuevo
          queda sin dibujo.
        </FieldDescription>
        {touched && selectionError && <FieldError>{selectionError}</FieldError>}
      </FieldSet>

      <Field data-invalid={touched && nameIssue ? true : undefined}>
        <FieldLabel htmlFor="merge-name">Nombre del lote nuevo</FieldLabel>
        <Input
          id="merge-name"
          value={name}
          maxLength={LOT_NAME_MAX}
          autoComplete="off"
          aria-invalid={touched && nameIssue !== null}
          onChange={(event) => setName(event.target.value)}
        />
        {touched && nameIssue && <FieldError>{nameIssue}</FieldError>}
      </Field>

      <Field data-invalid={touched && hectaresError ? true : undefined}>
        <FieldLabel htmlFor="merge-hectares">Hectáreas</FieldLabel>
        <NumberInput
          id="merge-hectares"
          className="max-w-64"
          min={0}
          step={0.1}
          value={hectares}
          onValueChange={(next) => {
            setHectaresEdited(true);
            setHectares(next);
          }}
        />
        {touched && hectaresError ? (
          <FieldError>{hectaresError}</FieldError>
        ) : (
          selected.length > 0 && (
            <FieldDescription>
              Suma de los elegidos: <span className="tabular-nums">{numberLabel(sum)} ha</span>.
              Podés corregirla.
            </FieldDescription>
          )
        )}
      </Field>

      {selected.length >= MIN_LOTS && (
        <Alert variant="info">
          <MdOutlineInfo aria-hidden />
          <AlertDescription>
            {mergedNames} dejan de estar en la lista y en el mapa, pero conservan sus cultivos y
            actividades. El lote nuevo arranca sin cultivo ni etiquetas.
          </AlertDescription>
        </Alert>
      )}
    </FormShell>
  );
}

interface MergeLotsDrawerProps extends Omit<MergeLotsFormProps, 'onClose'> {
  open: boolean;
  onClose: () => void;
}

/**
 * M1.3 · Unificar dos o más lotes vecinos en uno nuevo (solo el productor dueño). Las hectáreas se proponen con la
 * suma y se pueden corregir; la forma la calcula el backend. Los originales quedan inactivos con su historial.
 */
export default function MergeLotsDrawer({ open, onClose, ...props }: MergeLotsDrawerProps) {
  return (
    <FormDrawer open={open} onClose={onClose} size="full">
      <MergeLotsForm onClose={onClose} {...props} />
    </FormDrawer>
  );
}

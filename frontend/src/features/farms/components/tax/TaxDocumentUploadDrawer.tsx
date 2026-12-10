'use client';

import { useState } from 'react';
import type { Lot } from '@/core/models/farm-dashboard.model';
import {
  TAX_DOCUMENT_ACCEPT,
  TAX_DOCUMENT_DESCRIPTION_MAX,
  TAX_DOCUMENT_TYPES,
  TAX_DOCUMENT_TYPE_LABEL,
  formatFileSize,
  missingOfType,
  taxDocumentName,
  taxMonthLabel,
  validateTaxDocumentFile,
  validateTaxDocumentInput,
  type TaxDocumentMonth,
  type TaxDocumentType,
} from '@/core/models/tax-document.model';
import type { FarmTaxEntity } from '@/core/models/tax-entity.model';
import { taxDocumentsUploadApiRoute } from '@/shared/constants/routes';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/ui/components/Field';
import { FileInput } from '@/ui/components/FileInput';
import { Input } from '@/ui/components/Input';
import { NativeSelect, NativeSelectOption } from '@/ui/components/NativeSelect';
import { ToggleGroup, ToggleGroupItem } from '@/ui/components/ToggleGroup';
import FormDrawer, { FormShell } from '../dashboard/FormDrawer';

/** Con qué arranca el panel: el tipo y lo esperado que cubre (desde "Subir" en una fila que falta). */
export interface TaxDocumentUploadPreset {
  type: TaxDocumentType;
  checklistItemId: string | null;
}

interface TaxDocumentUploadFormProps {
  farmId: string;
  taxEntity: FarmTaxEntity;
  month: TaxDocumentMonth;
  lots: Lot[];
  preset: TaxDocumentUploadPreset;
  onClose: () => void;
  onSaved: (name: string) => void;
}

/** "Asignar solo" deja que el backend elija lo esperado del mismo tipo que falte. */
const AUTO = 'auto';
const NONE = 'none';
const NO_LOT = '';

function TaxDocumentUploadForm({
  farmId,
  taxEntity,
  month,
  lots,
  preset,
  onClose,
  onSaved,
}: TaxDocumentUploadFormProps) {
  const [type, setType] = useState<TaxDocumentType>(preset.type);
  const [covers, setCovers] = useState(preset.checklistItemId ?? AUTO);
  const [description, setDescription] = useState('');
  const [lotId, setLotId] = useState(NO_LOT);
  const [file, setFile] = useState<File | null>(null);
  const [touched, setTouched] = useState(false);

  const missing = missingOfType(month, type);
  const fileError = file ? validateTaxDocumentFile(file) : 'Elegí el archivo del documento.';
  const inputError = validateTaxDocumentInput({
    month: month.month,
    type,
    description,
    checklistItemId: null,
    lotId: null,
  });

  const submit = async () => {
    if (!file) return 'Elegí el archivo del documento.';
    const body = new FormData();
    body.append('month', month.month);
    body.append('type', type);
    if (description.trim()) body.append('description', description.trim());
    if (covers !== AUTO && covers !== NONE) body.append('checklistItemId', covers);
    if (lotId) body.append('lotId', lotId);
    body.append('file', file, file.name);

    try {
      const res = await fetch(taxDocumentsUploadApiRoute(farmId, taxEntity.id), {
        method: 'POST',
        body,
      });
      if (res.ok) {
        onSaved(taxDocumentName({ type, description: description.trim() || null }));
        return null;
      }
      if (res.status === 401) return 'Tu sesión venció. Volvé a ingresar para subir el documento.';
      if (res.status === 403) return 'No tenés permiso para subir documentos de este campo.';
      if (res.status === 413) return 'El archivo no puede pasar de 10 MB.';
      const problem = (await res.json().catch(() => null)) as { detail?: unknown } | null;
      return typeof problem?.detail === 'string'
        ? problem.detail
        : 'No pudimos subir el documento. Probá de nuevo en unos minutos.';
    } catch {
      return 'No pudimos subir el documento. Probá de nuevo en unos minutos.';
    }
  };

  return (
    <FormShell
      onClose={onClose}
      title="Subir documento"
      description={`${taxMonthLabel(month.month)} · CUIT ${taxEntity.formattedCuit}. PDF, JPG o PNG de hasta 10 MB.`}
      submitLabel="Subir documento"
      pendingLabel="Subiendo…"
      validate={() => {
        setTouched(true);
        return !fileError && !inputError;
      }}
      onSubmit={submit}
    >
      <Field>
        <FieldLabel id="doc-type-label">Qué es</FieldLabel>
        <ToggleGroup
          aria-labelledby="doc-type-label"
          value={[type]}
          onValueChange={(next) => {
            // Tocar la opción activa la desmarcaría: siempre queda una elegida.
            if (!next[0]) return;
            setType(next[0] as TaxDocumentType);
            setCovers(AUTO);
          }}
          className="flex-wrap"
        >
          {TAX_DOCUMENT_TYPES.map((option) => (
            <ToggleGroupItem key={option} value={option}>
              {TAX_DOCUMENT_TYPE_LABEL[option]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </Field>

      <Field>
        <FieldLabel htmlFor="doc-covers">Cubre lo esperado</FieldLabel>
        <NativeSelect
          id="doc-covers"
          className="w-full"
          value={covers}
          onChange={(event) => setCovers(event.target.value)}
        >
          {missing.length > 0 && <NativeSelectOption value={AUTO}>Asignar solo</NativeSelectOption>}
          {missing.map((item) => (
            <NativeSelectOption key={item.id} value={item.id}>
              {taxDocumentName(item)}
            </NativeSelectOption>
          ))}
          <NativeSelectOption value={missing.length > 0 ? NONE : AUTO}>
            Ninguno de lo esperado
          </NativeSelectOption>
        </NativeSelect>
        <FieldDescription>
          Si no elegís, se asigna a lo esperado del mismo tipo que falte.
        </FieldDescription>
      </Field>

      <Field data-invalid={touched && inputError ? true : undefined}>
        <FieldLabel htmlFor="doc-description">
          {type === 'Other' ? 'Qué documento es' : 'Descripción (opcional)'}
        </FieldLabel>
        <Input
          id="doc-description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={TAX_DOCUMENT_DESCRIPTION_MAX}
          placeholder="Por ejemplo, facturas 0001 a 0012"
          autoComplete="off"
          aria-invalid={touched && inputError !== null}
        />
        {touched && inputError && <FieldError>{inputError}</FieldError>}
      </Field>

      <Field data-invalid={touched && fileError ? true : undefined}>
        <FieldLabel htmlFor="doc-file">Archivo</FieldLabel>
        <FileInput
          id="doc-file"
          accept={TAX_DOCUMENT_ACCEPT}
          label="Elegí el archivo o soltalo acá"
          helperText={
            file ? `${file.name} · ${formatFileSize(file.size)}` : 'PDF, JPG o PNG de hasta 10 MB'
          }
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          aria-invalid={touched && fileError !== null}
        />
        {touched && fileError && <FieldError>{fileError}</FieldError>}
      </Field>

      {lots.length > 0 && (
        <Field>
          <FieldLabel htmlFor="doc-lot">Lote (opcional)</FieldLabel>
          <NativeSelect
            id="doc-lot"
            className="w-full"
            value={lotId}
            onChange={(event) => setLotId(event.target.value)}
          >
            <NativeSelectOption value={NO_LOT}>Sin lote</NativeSelectOption>
            {lots.map((lot) => (
              <NativeSelectOption key={lot.id} value={lot.id}>
                {lot.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
      )}
    </FormShell>
  );
}

interface TaxDocumentUploadDrawerProps extends Omit<
  TaxDocumentUploadFormProps,
  'taxEntity' | 'month' | 'preset'
> {
  open: boolean;
  /** Quedan puestos al cerrar para que la animación de salida no quede vacía. */
  taxEntity: FarmTaxEntity | null;
  month: TaxDocumentMonth | null;
  preset: TaxDocumentUploadPreset;
}

/** Subida de un documento del mes con su archivo: la hacen el productor dueño o el contador del equipo. */
export default function TaxDocumentUploadDrawer({
  open,
  taxEntity,
  month,
  preset,
  ...props
}: TaxDocumentUploadDrawerProps) {
  return (
    <FormDrawer open={open} onClose={props.onClose}>
      {taxEntity && month && (
        <TaxDocumentUploadForm
          key={`${preset.type}-${preset.checklistItemId ?? ''}`}
          taxEntity={taxEntity}
          month={month}
          preset={preset}
          {...props}
        />
      )}
    </FormDrawer>
  );
}

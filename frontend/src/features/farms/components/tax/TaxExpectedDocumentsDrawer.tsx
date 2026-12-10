'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { MdOutlineDelete } from 'react-icons/md';
import {
  addExpectedDocumentAction,
  removeExpectedDocumentAction,
} from '@/core/actions/tax-documents.action';
import {
  EXPECTED_DOCUMENT_DESCRIPTION_MAX,
  TAX_DOCUMENT_TYPES,
  TAX_DOCUMENT_TYPE_LABEL,
  taxDocumentName,
  type TaxDocumentMonth,
  type TaxDocumentType,
} from '@/core/models/tax-document.model';
import type { FarmTaxEntity } from '@/core/models/tax-entity.model';
import { Button } from '@/ui/components/Button';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/ui/components/Field';
import { Input } from '@/ui/components/Input';
import { NativeSelect, NativeSelectOption } from '@/ui/components/NativeSelect';
import { toast } from '@/ui/components/Toaster';
import FormDrawer, { FormShell, failureCopy } from '../dashboard/FormDrawer';

interface ExpectedDocumentsFormProps {
  farmId: string;
  taxEntity: FarmTaxEntity;
  /** El mes en curso: lo esperado se carga y se saca desde acá. */
  month: TaxDocumentMonth;
  onClose: () => void;
}

function ExpectedDocumentsForm({ farmId, taxEntity, month, onClose }: ExpectedDocumentsFormProps) {
  const router = useRouter();
  const [type, setType] = useState<TaxDocumentType>('BankStatement');
  const [description, setDescription] = useState('');
  const [touched, setTouched] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const descriptionError =
    type === 'Other' && !description.trim() ? 'Escribí qué documento se espera.' : null;

  const add = async () => {
    const outcome = await addExpectedDocumentAction(
      farmId,
      taxEntity.id,
      type,
      description.trim() || null
    );
    if (outcome.status !== 'ok') return failureCopy(outcome);
    toast.success('Lo sumaste a lo que se espera', {
      description: taxDocumentName({ type, description: description.trim() || null }),
    });
    setDescription('');
    setTouched(false);
    router.refresh();
    return null;
  };

  const remove = async (itemId: string, name: string) => {
    setRemovingId(itemId);
    const outcome = await removeExpectedDocumentAction(farmId, taxEntity.id, itemId);
    setRemovingId(null);
    if (outcome.status === 'ok') {
      toast.success('Ya no se espera desde este mes', { description: name });
      router.refresh();
    } else {
      toast.error(failureCopy(outcome));
    }
  };

  return (
    <FormShell
      onClose={onClose}
      title="Lo que se espera cada mes"
      description={`CUIT ${taxEntity.formattedCuit}. Lo que sumes se pide desde este mes; lo que saques deja de pedirse desde este mes y los anteriores no cambian.`}
      submitLabel="Sumar"
      pendingLabel="Sumando…"
      validate={() => {
        setTouched(true);
        return !descriptionError;
      }}
      onSubmit={add}
    >
      {month.expected.length > 0 ? (
        <ul aria-label="Lo que se espera" className="border-border flex flex-col rounded-lg border">
          {month.expected.map((item) => {
            const name = taxDocumentName(item);
            return (
              <li
                key={item.id}
                className="border-border flex items-center gap-3 border-t px-3 py-2 first:border-t-0"
              >
                <span className="text-body text-foreground min-w-0 flex-1 font-medium">{name}</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={removingId === item.id}
                  onClick={() => void remove(item.id, name)}
                  aria-label={`Dejar de esperar ${name}`}
                >
                  <MdOutlineDelete data-icon="inline-start" aria-hidden />
                  Sacar
                </Button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-body-sm text-muted-foreground">
          Todavía no se espera nada. Sumá los extractos de cada banco, las facturas o lo que se pida
          todos los meses.
        </p>
      )}

      <Field>
        <FieldLabel htmlFor="expected-type">Qué se espera</FieldLabel>
        <NativeSelect
          id="expected-type"
          className="w-full"
          value={type}
          onChange={(event) => setType(event.target.value as TaxDocumentType)}
        >
          {TAX_DOCUMENT_TYPES.map((option) => (
            <NativeSelectOption key={option} value={option}>
              {TAX_DOCUMENT_TYPE_LABEL[option]}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </Field>

      <Field data-invalid={touched && descriptionError ? true : undefined}>
        <FieldLabel htmlFor="expected-description">
          {type === 'Other' ? 'Qué documento es' : 'Detalle (opcional)'}
        </FieldLabel>
        <Input
          id="expected-description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={EXPECTED_DOCUMENT_DESCRIPTION_MAX}
          placeholder="Por ejemplo, Banco Nación"
          autoComplete="off"
          aria-invalid={touched && descriptionError !== null}
        />
        {touched && descriptionError ? (
          <FieldError>{descriptionError}</FieldError>
        ) : (
          <FieldDescription>
            Sirve para distinguir dos del mismo tipo, como dos bancos.
          </FieldDescription>
        )}
      </Field>
    </FormShell>
  );
}

interface TaxExpectedDocumentsDrawerProps extends Omit<
  ExpectedDocumentsFormProps,
  'taxEntity' | 'month'
> {
  open: boolean;
  taxEntity: FarmTaxEntity | null;
  month: TaxDocumentMonth | null;
}

/** Lo que se espera cada mes de un CUIT: lo cargan y lo sacan el productor dueño o el contador del equipo. */
export default function TaxExpectedDocumentsDrawer({
  open,
  taxEntity,
  month,
  ...props
}: TaxExpectedDocumentsDrawerProps) {
  return (
    <FormDrawer open={open} onClose={props.onClose}>
      {taxEntity && month && (
        <ExpectedDocumentsForm taxEntity={taxEntity} month={month} {...props} />
      )}
    </FormDrawer>
  );
}

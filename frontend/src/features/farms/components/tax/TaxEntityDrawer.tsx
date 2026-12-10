'use client';

import { useState } from 'react';
import { MdErrorOutline } from 'react-icons/md';
import {
  addFarmTaxEntityAction,
  removeFarmTaxEntityAction,
  updateFarmTaxEntityAction,
} from '@/core/actions/tax-entities.action';
import {
  LEGAL_NAME_MAX,
  TAX_ENTITY_TYPES,
  TAX_ENTITY_TYPE_LABEL,
  VAT_CONDITIONS,
  VAT_CONDITION_LABEL,
  isValidCuit,
  type FarmTaxEntity,
  type TaxEntityType,
  type VatCondition,
} from '@/core/models/tax-entity.model';
import { AR_PROVINCES } from '@/shared/constants/coverage';
import { Alert, AlertDescription } from '@/ui/components/Alert';
import { Button } from '@/ui/components/Button';
import { Checkbox } from '@/ui/components/Checkbox';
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
import { ToggleGroup, ToggleGroupItem } from '@/ui/components/ToggleGroup';
import FormDrawer, { FormShell, failureCopy } from '../dashboard/FormDrawer';

const NO_PROVINCE = '';

interface TaxEntityFormProps {
  farmId: string;
  /** Nombre del productor: el CUIT es suyo y puede estar en otros de sus campos. */
  producerName: string;
  /** Corregir el CUIT del campo; sin él, es un alta. */
  taxEntity: FarmTaxEntity | null;
  onClose: () => void;
  /** Se guardó o se sacó: el mensaje para el aviso. */
  onSaved: (message: string) => void;
}

function TaxEntityForm({ farmId, producerName, taxEntity, onClose, onSaved }: TaxEntityFormProps) {
  const [cuit, setCuit] = useState(taxEntity?.formattedCuit ?? '');
  const [legalName, setLegalName] = useState(taxEntity?.legalName ?? '');
  const [type, setType] = useState<TaxEntityType>(taxEntity?.type ?? 'Individual');
  const [vatCondition, setVatCondition] = useState<VatCondition>(
    taxEntity?.vatCondition ?? 'RegisteredTaxpayer'
  );
  const [province, setProvince] = useState(taxEntity?.province ?? NO_PROVINCE);
  const [multilateral, setMultilateral] = useState(taxEntity?.hasMultilateralAgreement ?? false);
  const [touched, setTouched] = useState(false);
  const [cuitBlurred, setCuitBlurred] = useState(false);

  const [removing, setRemoving] = useState(false);
  const [removePending, setRemovePending] = useState(false);
  const [removeError, setRemoveError] = useState<string | null>(null);

  const cuitError = !cuit.trim()
    ? 'Escribí el CUIT.'
    : isValidCuit(cuit)
      ? null
      : 'El CUIT no es válido. Revisá los 11 dígitos.';
  const legalNameError = legalName.trim() ? null : 'Escribí la razón social.';
  const showCuitError = (touched || cuitBlurred) && cuitError !== null;
  const showLegalNameError = touched && legalNameError !== null;

  const submit = async () => {
    const input = {
      cuit,
      legalName,
      type,
      vatCondition,
      province: province || null,
      hasMultilateralAgreement: multilateral,
    };
    const outcome = taxEntity
      ? await updateFarmTaxEntityAction(farmId, taxEntity.id, input)
      : await addFarmTaxEntityAction(farmId, input);
    if (outcome.status === 'ok') {
      onSaved(
        taxEntity
          ? 'Guardaste los datos fiscales'
          : `Cargaste el CUIT ${outcome.data.formattedCuit}`
      );
      return null;
    }
    return failureCopy(outcome);
  };

  const confirmRemove = async () => {
    if (!taxEntity) return;
    setRemovePending(true);
    setRemoveError(null);
    const outcome = await removeFarmTaxEntityAction(farmId, taxEntity.id);
    setRemovePending(false);
    if (outcome.status === 'ok') {
      setRemoving(false);
      onSaved(`Sacaste el CUIT ${taxEntity.formattedCuit} del campo`);
      return;
    }
    setRemoveError(failureCopy(outcome));
  };

  return (
    <FormShell
      onClose={onClose}
      title={taxEntity ? 'Editar datos fiscales' : 'Cargar CUIT'}
      description={
        taxEntity
          ? `Si el CUIT también está en otro campo de ${producerName}, el cambio se ve en los dos.`
          : 'Si ya lo cargaste en otro campo, se usa el mismo y se actualizan sus datos.'
      }
      submitLabel={taxEntity ? 'Guardar cambios' : 'Cargar CUIT'}
      pendingLabel="Guardando…"
      validate={() => {
        setTouched(true);
        return !cuitError && !legalNameError;
      }}
      onSubmit={submit}
      secondaryAction={
        taxEntity && (
          <Button type="button" variant="destructive" size="lg" onClick={() => setRemoving(true)}>
            Sacar del campo
          </Button>
        )
      }
    >
      <Field data-invalid={showCuitError ? true : undefined}>
        <FieldLabel htmlFor="tax-cuit">CUIT</FieldLabel>
        <Input
          id="tax-cuit"
          value={cuit}
          onChange={(event) => setCuit(event.target.value)}
          onBlur={() => setCuitBlurred(true)}
          inputMode="numeric"
          autoComplete="off"
          maxLength={13}
          placeholder="20-12345678-6"
          aria-invalid={showCuitError}
          aria-describedby="tax-cuit-hint"
          autoFocus
        />
        {showCuitError ? (
          <FieldError>{cuitError}</FieldError>
        ) : (
          <FieldDescription id="tax-cuit-hint">11 dígitos, con o sin guiones.</FieldDescription>
        )}
      </Field>

      <Field data-invalid={showLegalNameError ? true : undefined}>
        <FieldLabel htmlFor="tax-legal-name">Razón social</FieldLabel>
        <Input
          id="tax-legal-name"
          value={legalName}
          onChange={(event) => setLegalName(event.target.value)}
          maxLength={LEGAL_NAME_MAX}
          autoComplete="off"
          aria-invalid={showLegalNameError}
        />
        {showLegalNameError && <FieldError>{legalNameError}</FieldError>}
      </Field>

      <Field>
        <FieldLabel htmlFor="tax-type">Tipo de persona</FieldLabel>
        <NativeSelect
          id="tax-type"
          value={type}
          onChange={(event) => setType(event.target.value as TaxEntityType)}
        >
          {TAX_ENTITY_TYPES.map((option) => (
            <NativeSelectOption key={option} value={option}>
              {TAX_ENTITY_TYPE_LABEL[option]}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </Field>

      <Field>
        <FieldLabel id="tax-vat-label">Condición frente al IVA</FieldLabel>
        <ToggleGroup
          aria-labelledby="tax-vat-label"
          value={[vatCondition]}
          onValueChange={(next) => {
            // Tocar la opción activa la desmarcaría: siempre queda una elegida.
            if (next[0]) setVatCondition(next[0] as VatCondition);
          }}
          className="flex-wrap"
        >
          {VAT_CONDITIONS.map((option) => (
            <ToggleGroupItem key={option} value={option}>
              {VAT_CONDITION_LABEL[option]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </Field>

      <Field>
        <FieldLabel htmlFor="tax-province">Provincia del domicilio fiscal (opcional)</FieldLabel>
        <NativeSelect
          id="tax-province"
          value={province}
          onChange={(event) => setProvince(event.target.value)}
        >
          <NativeSelectOption value={NO_PROVINCE}>Sin elegir</NativeSelectOption>
          {AR_PROVINCES.map((name) => (
            <NativeSelectOption key={name} value={name}>
              {name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </Field>

      <Field orientation="horizontal">
        <Checkbox
          id="tax-multilateral"
          checked={multilateral}
          onCheckedChange={(checked) => setMultilateral(checked === true)}
        />
        <FieldLabel htmlFor="tax-multilateral">
          Tributa Ingresos Brutos por Convenio Multilateral
        </FieldLabel>
      </Field>

      {taxEntity && (
        <Dialog
          open={removing}
          onOpenChange={(open) => !removePending && !open && setRemoving(false)}
        >
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>¿Sacar el CUIT {taxEntity.formattedCuit} del campo?</DialogTitle>
              <DialogDescription>
                Deja de figurar en este campo. Sus datos quedan guardados para {producerName} y sus
                otros campos.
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
                loadingText="Sacando…"
              >
                Sacar del campo
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </FormShell>
  );
}

interface TaxEntityDrawerProps extends TaxEntityFormProps {
  open: boolean;
}

/** Alta o corrección del CUIT del campo: la hacen el productor dueño o el contador del equipo. */
export default function TaxEntityDrawer({ open, ...props }: TaxEntityDrawerProps) {
  return (
    <FormDrawer open={open} onClose={props.onClose}>
      <TaxEntityForm {...props} />
    </FormDrawer>
  );
}

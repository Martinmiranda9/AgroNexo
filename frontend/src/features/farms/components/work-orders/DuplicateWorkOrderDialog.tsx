'use client';

import { useState } from 'react';
import { duplicateWorkOrderAction } from '@/core/actions/work-order.action';
import type { FarmActivity, Lot } from '@/core/models/farm-dashboard.model';
import { Button } from '@/ui/components/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/ui/components/Dialog';
import { Field, FieldError, FieldLabel } from '@/ui/components/Field';
import { NativeSelect, NativeSelectOption } from '@/ui/components/NativeSelect';
import { failureCopy } from '../dashboard/FormDrawer';

interface DuplicateWorkOrderDialogProps {
  farmId: string;
  /** La orden a copiar; `null` cierra el diálogo. */
  order: FarmActivity | null;
  lots: Lot[];
  onClose: () => void;
  onDuplicated: (copy: FarmActivity) => void;
}

/** "Duplicar para otro lote": misma labor, responsable e insumos; la copia queda Pendiente. */
export default function DuplicateWorkOrderDialog({
  farmId,
  order,
  lots,
  onClose,
  onDuplicated,
}: DuplicateWorkOrderDialogProps) {
  const others = lots.filter((lot) => lot.id !== order?.lot?.id);
  const [lotId, setLotId] = useState('');
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const chosen = others.some((lot) => lot.id === lotId) ? lotId : (others[0]?.id ?? '');

  const duplicate = async () => {
    if (!order || !chosen) return;
    setPending(true);
    setFailure(null);
    const outcome = await duplicateWorkOrderAction(farmId, order.id, chosen);
    setPending(false);
    if (outcome.status === 'ok') onDuplicated(outcome.data);
    else setFailure(failureCopy(outcome));
  };

  return (
    <Dialog open={order !== null} onOpenChange={(next) => !pending && !next && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Duplicar para otro lote</DialogTitle>
          <DialogDescription>
            {order?.title}: misma labor, responsable e insumos. La copia queda Pendiente.
          </DialogDescription>
        </DialogHeader>

        {others.length > 0 ? (
          <Field data-invalid={failure ? true : undefined}>
            <FieldLabel htmlFor="duplicate-lot">Lote</FieldLabel>
            <NativeSelect
              id="duplicate-lot"
              value={chosen}
              onChange={(event) => setLotId(event.target.value)}
            >
              {others.map((lot) => (
                <NativeSelectOption key={lot.id} value={lot.id}>
                  {lot.name} · {lot.hectares} ha
                </NativeSelectOption>
              ))}
            </NativeSelect>
            {failure && <FieldError>{failure}</FieldError>}
          </Field>
        ) : (
          <p className="text-body-sm text-muted-foreground">
            El campo no tiene otro lote para copiar la orden.
          </p>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" size="lg" onClick={onClose} disabled={pending}>
            Cancelar
          </Button>
          <Button
            type="button"
            size="lg"
            loading={pending}
            loadingText="Duplicando…"
            disabled={!chosen}
            onClick={duplicate}
          >
            Duplicar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

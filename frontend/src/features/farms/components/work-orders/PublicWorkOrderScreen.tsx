'use client';

import { useState } from 'react';
import { MdCheck, MdErrorOutline, MdOutlineLinkOff } from 'react-icons/md';
import { reportPublicWorkOrderProgressAction } from '@/core/actions/public-work-order.action';
import type { PublicWorkOrder } from '@/core/models/work-order.model';
import { Alert, AlertDescription } from '@/ui/components/Alert';
import { Badge, BadgeDot } from '@/ui/components/Badge';
import BrandLogo from '@/ui/components/BrandLogo';
import { Button } from '@/ui/components/Button';
import { Card } from '@/ui/components/Card';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/ui/components/Empty';
import { Field, FieldDescription, FieldLabel } from '@/ui/components/Field';
import FieldShape, { hasFieldShape } from '@/ui/components/FieldShape';
import IconContainer from '@/ui/components/IconContainer';
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from '@/ui/components/Item';
import { NumberInput } from '@/ui/components/NumberInput';
import { ACTIVITY_STATUS_LABEL, formatFullDate, numberLabel } from '../../lib/dashboard-view';
import {
  DOSE_UNIT_LABEL,
  INPUT_TYPE_LABEL,
  doseLabel,
  totalLabel,
} from '../../lib/work-order-view';
import { STATUS_BADGE } from '../dashboard/ActivityTable';
import { failureCopy } from '../dashboard/FormDrawer';

type Step = 'view' | 'finishing' | 'done';

interface PublicWorkOrderScreenProps {
  token: string;
  /** `null`: el link no existe, venció o la orden ya se finalizó. */
  order: PublicWorkOrder | null;
}

/**
 * La orden para el contratista, sin cuenta (`/o/{token}`): el lote, qué aplicar y para cuándo. Marca "Empecé" y
 * "Terminé" con las hectáreas y la dosis aplicada; al terminar, el link deja de servir.
 */
export default function PublicWorkOrderScreen({
  token,
  order: initial,
}: PublicWorkOrderScreenProps) {
  const [order, setOrder] = useState(initial);
  const [step, setStep] = useState<Step>('view');
  const [hectares, setHectares] = useState<number>(
    initial?.hectaresWorked ?? initial?.lotHectares ?? NaN
  );
  const [doses, setDoses] = useState<Record<string, number>>(() =>
    Object.fromEntries((initial?.inputs ?? []).map((i) => [i.id, i.dose]))
  );
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const report = async (status: 'InProgress' | 'Completed') => {
    setPending(true);
    setFailure(null);
    const outcome = await reportPublicWorkOrderProgressAction(token, {
      status,
      hectares: Number.isFinite(hectares) && hectares > 0 ? hectares : null,
      executedOn: null,
      note: null,
      appliedInputs:
        status === 'Completed'
          ? Object.entries(doses).map(([inputId, appliedDose]) => ({ inputId, appliedDose }))
          : [],
    });
    setPending(false);
    if (outcome.status === 'ok') {
      setOrder(outcome.data);
      setStep(status === 'Completed' ? 'done' : 'view');
    } else {
      setFailure(
        outcome.status === 'not-found'
          ? 'Este link ya no está disponible: puede que la orden se haya finalizado o que el link haya vencido.'
          : failureCopy(outcome)
      );
    }
  };

  return (
    <div className="bg-background flex min-h-[100dvh] flex-col">
      <header className="border-border bg-card flex flex-col gap-1 border-b px-4 py-3">
        <BrandLogo />
        {order && (
          <p className="text-body-sm text-muted-foreground">
            {[order.farmName, order.locality].filter(Boolean).join(' · ')}
          </p>
        )}
      </header>

      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-3 px-4 py-4">
        {!order && (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <MdOutlineLinkOff aria-hidden />
              </EmptyMedia>
              <EmptyTitle role="heading" aria-level={1}>
                Este link ya no está disponible
              </EmptyTitle>
              <EmptyDescription>
                Puede que la orden ya esté finalizada o que el link haya vencido. Pedile uno nuevo a
                quien te lo mandó.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}

        {order && step === 'done' && (
          <Empty>
            <EmptyHeader>
              <EmptyMedia>
                <IconContainer tone="brand">
                  <MdCheck aria-hidden />
                </IconContainer>
              </EmptyMedia>
              <EmptyTitle role="heading" aria-level={1}>
                ¡Listo, gracias!
              </EmptyTitle>
              <EmptyDescription>
                La orden quedó finalizada
                {order.hectaresWorked !== null && ` con ${numberLabel(order.hectaresWorked)} ha`}.
                El equipo del campo ya lo ve en AgroNexo. Este link deja de funcionar ahora que la
                orden está terminada.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}

        {order && step !== 'done' && (
          <>
            <div className="flex flex-col gap-1.5">
              {order.assigneeName && (
                <p className="text-body-sm text-muted-foreground">
                  Orden para {order.assigneeName}
                </p>
              )}
              <h1 className="text-heading-md text-foreground font-semibold">{order.title}</h1>
              <div className="flex flex-wrap gap-1.5">
                <Badge variant={STATUS_BADGE[order.status]}>
                  <BadgeDot />
                  {ACTIVITY_STATUS_LABEL[order.status]}
                  {order.status === 'InProgress' &&
                    order.hectaresWorked !== null &&
                    ` · ${numberLabel(order.hectaresWorked)} ha`}
                </Badge>
                <Badge variant="outline">
                  Para el {formatFullDate(order.plannedDate ?? order.date)}
                </Badge>
              </div>
            </div>

            {order.lotName && (
              <Card className="flex flex-col gap-2 p-3">
                {hasFieldShape(order.lotBoundaryCoordinates) && (
                  <FieldShape
                    points={order.lotBoundaryCoordinates}
                    label={`Contorno de ${order.lotName}`}
                    className="bg-surface-sunken h-36 w-full rounded-xl p-2"
                  />
                )}
                <div className="text-body-sm flex justify-between">
                  <span className="text-foreground font-semibold">{order.lotName}</span>
                  {order.lotHectares !== null && (
                    <span className="tabular-nums">{numberLabel(order.lotHectares)} ha</span>
                  )}
                </div>
              </Card>
            )}

            {order.inputs.length > 0 && (
              <section aria-labelledby="public-inputs-title" className="flex flex-col gap-2">
                <h2 id="public-inputs-title" className="text-body text-foreground font-semibold">
                  Qué aplicar
                </h2>
                <ul className="flex flex-col gap-2">
                  {order.inputs.map((input) => (
                    <Item key={input.id} variant="outline" render={<li />}>
                      <ItemContent>
                        <ItemTitle>{input.productName}</ItemTitle>
                        <ItemDescription>
                          {INPUT_TYPE_LABEL[input.type]} · {doseLabel(input.dose, input.doseUnit)}
                        </ItemDescription>
                      </ItemContent>
                      {input.totalAmount !== null && (
                        <ItemActions className="text-foreground font-semibold tabular-nums">
                          {totalLabel(input.totalAmount, input.totalUnit)}
                        </ItemActions>
                      )}
                    </Item>
                  ))}
                </ul>
              </section>
            )}

            {order.notes && <p className="text-body-sm text-muted-foreground">{order.notes}</p>}

            {step === 'finishing' && (
              <Card className="flex flex-col gap-4 p-4">
                <h2 className="text-body text-foreground font-semibold">Lo que hiciste</h2>
                <Field>
                  <FieldLabel htmlFor="public-hectares">Hectáreas hechas</FieldLabel>
                  <NumberInput
                    id="public-hectares"
                    min={0}
                    value={hectares}
                    onValueChange={setHectares}
                  />
                  {order.lotHectares !== null && (
                    <FieldDescription>
                      El lote tiene {numberLabel(order.lotHectares)} ha.
                    </FieldDescription>
                  )}
                </Field>
                {order.inputs.map((input) => (
                  <Field key={input.id}>
                    <FieldLabel htmlFor={`public-dose-${input.id}`}>
                      {input.productName} aplicado ({DOSE_UNIT_LABEL[input.doseUnit]})
                    </FieldLabel>
                    <NumberInput
                      id={`public-dose-${input.id}`}
                      min={0}
                      value={doses[input.id]}
                      onValueChange={(value) =>
                        setDoses((current) => ({ ...current, [input.id]: value }))
                      }
                    />
                  </Field>
                ))}
              </Card>
            )}

            {failure && (
              <Alert variant="destructive" role="alert">
                <MdErrorOutline aria-hidden />
                <AlertDescription>{failure}</AlertDescription>
              </Alert>
            )}
          </>
        )}
      </main>

      {order && step !== 'done' && (
        <footer className="border-border bg-card sticky bottom-0 flex gap-2 border-t px-4 py-3">
          {step === 'view' ? (
            <>
              {order.status !== 'InProgress' && (
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  className="flex-1"
                  loading={pending}
                  loadingText="Guardando…"
                  onClick={() => report('InProgress')}
                >
                  Empecé
                </Button>
              )}
              <Button
                type="button"
                size="lg"
                className="flex-1"
                disabled={pending}
                onClick={() => setStep('finishing')}
              >
                Terminé
              </Button>
            </>
          ) : (
            <>
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="flex-1"
                disabled={pending}
                onClick={() => setStep('view')}
              >
                Volver
              </Button>
              <Button
                type="button"
                size="lg"
                className="flex-1"
                loading={pending}
                loadingText="Guardando…"
                onClick={() => report('Completed')}
              >
                Confirmar
              </Button>
            </>
          )}
        </footer>
      )}
    </div>
  );
}

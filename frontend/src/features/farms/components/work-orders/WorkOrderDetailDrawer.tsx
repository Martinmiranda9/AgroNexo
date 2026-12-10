'use client';

import { useEffect, useState } from 'react';
import {
  MdErrorOutline,
  MdOutlineContentCopy,
  MdOutlineDownload,
  MdOutlineEdit,
  MdOutlineLock,
  MdOutlineSend,
} from 'react-icons/md';
import {
  createWorkOrderShareLinkAction,
  getWorkOrderAction,
} from '@/core/actions/work-order.action';
import type { FarmActivity } from '@/core/models/farm-dashboard.model';
import type { WorkOrderDetail } from '@/core/models/work-order.model';
import { professionalRoleLabel } from '@/shared/constants/roles';
import { publicWorkOrderRoute, workOrderPdfRoute } from '@/shared/constants/routes';
import { Alert, AlertDescription } from '@/ui/components/Alert';
import { Badge, BadgeDot } from '@/ui/components/Badge';
import { Button } from '@/ui/components/Button';
import { DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle } from '@/ui/components/Drawer';
import FieldShape, { hasFieldShape } from '@/ui/components/FieldShape';
import { Skeleton } from '@/ui/components/Skeleton';
import { Spinner } from '@/ui/components/Spinner';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/ui/components/Table';
import { toast } from '@/ui/components/Toaster';
import {
  ACTIVITY_STATUS_LABEL,
  ACTIVITY_TYPE_LABEL,
  authorRoleLabel,
  formatFullDate,
  numberLabel,
} from '../../lib/dashboard-view';
import {
  INPUT_TYPE_LABEL,
  deviationLabel,
  doseLabel,
  totalLabel,
  whatsappMessage,
  whatsappUrl,
} from '../../lib/work-order-view';
import { kgPerHaLabel, tonnesLabel } from '../../lib/harvest-view';
import { STATUS_BADGE } from '../dashboard/ActivityTable';
import { failureCopy } from '../dashboard/FormDrawer';
import FarmDrawer, {
  DRAWER_BODY,
  DRAWER_FOOTER,
  DRAWER_HEADER,
  FarmDrawerCloseButton,
} from '../FarmDrawer';

const HISTORY_TIME = new Intl.DateTimeFormat('es-AR', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: 'America/Argentina/Buenos_Aires',
});

interface WorkOrderDetailDrawerProps {
  farmId: string;
  farmName: string;
  /** La orden a mostrar; `null` cierra el panel. */
  orderId: string | null;
  /** Cambia cada vez que la lista se actualiza, para volver a traer el detalle. */
  version: number;
  canCreateOrders: boolean;
  archived: boolean;
  onClose: () => void;
  onExecute: (order: FarmActivity) => void;
  onEdit: (order: FarmActivity) => void;
  onDuplicate: (order: FarmActivity) => void;
  onComplete: (order: FarmActivity) => void;
}

type Load =
  | { status: 'loading' }
  | { status: 'ok'; order: WorkOrderDetail }
  | { status: 'error'; message: string };

/**
 * Detalle de una orden o tarea: el lote, el responsable, los insumos con lo recomendado y lo aplicado (resaltado
 * cuando difiere un 10 % o más), lo ejecutado y el historial de estados. Desde acá se descarga en PDF, se manda por
 * WhatsApp al contratista, se duplica para otro lote y se carga lo ejecutado.
 */
export default function WorkOrderDetailDrawer({
  farmId,
  farmName,
  orderId,
  version,
  canCreateOrders,
  archived,
  onClose,
  onExecute,
  onEdit,
  onDuplicate,
  onComplete,
}: WorkOrderDetailDrawerProps) {
  const [load, setLoad] = useState<Load>({ status: 'loading' });
  const [sharing, setSharing] = useState(false);

  useEffect(() => {
    if (!orderId) return;
    let cancelled = false;
    setLoad({ status: 'loading' });
    getWorkOrderAction(farmId, orderId).then((result) => {
      if (cancelled) return;
      if (result.status === 'ok') setLoad({ status: 'ok', order: result.order });
      else
        setLoad({
          status: 'error',
          message:
            result.status === 'not-found'
              ? 'No encontramos la orden. Puede que la hayan borrado o que no tengas acceso.'
              : 'No pudimos traer la orden. Probá de nuevo en unos minutos.',
        });
    });
    return () => {
      cancelled = true;
    };
  }, [farmId, orderId, version]);

  /** Arma el link del contratista y abre WhatsApp con el resumen; la ventana se abre antes para que no la bloqueen. */
  const share = async (order: WorkOrderDetail) => {
    const win = window.open('', '_blank');
    setSharing(true);
    const outcome = await createWorkOrderShareLinkAction(farmId, order.id);
    setSharing(false);
    if (outcome.status !== 'ok') {
      win?.close();
      toast.error(failureCopy(outcome));
      return;
    }
    const url = `${window.location.origin}${publicWorkOrderRoute(outcome.data.token)}`;
    const target = whatsappUrl(whatsappMessage(order, farmName, url));
    if (win) win.location.href = target;
    else window.location.href = target;
    toast.success('Armamos el link para el contratista', {
      description: 'Vence en 30 días o cuando la orden se finalice.',
    });
  };

  const order = load.status === 'ok' ? load.order : null;
  const open = order !== null && order.status !== 'Completed';
  const kind = order?.isWorkOrder
    ? 'Orden de trabajo'
    : order?.type === 'Task'
      ? 'Tarea'
      : 'Actividad';

  return (
    <FarmDrawer open={orderId !== null} onClose={onClose}>
      <div className="flex min-h-0 flex-1 flex-col">
        <DrawerHeader className={DRAWER_HEADER}>
          <DrawerDescription>
            {order ? `${kind} · ${ACTIVITY_TYPE_LABEL[order.type]}` : 'Orden'}
          </DrawerDescription>
          <DrawerTitle className="pr-10">{order?.title ?? 'Detalle de la orden'}</DrawerTitle>
          {order && (
            <div className="flex flex-wrap gap-1.5">
              <Badge variant={STATUS_BADGE[order.status]}>
                <BadgeDot />
                {ACTIVITY_STATUS_LABEL[order.status]}
              </Badge>
              {order.visibility === 'Private' && (
                <Badge variant="outline">
                  <MdOutlineLock aria-hidden />
                  Privada
                </Badge>
              )}
              {order.inputs.some((i) => i.deviatesFromRecommended) && (
                <Badge variant="warning">Aplicado distinto a lo recomendado</Badge>
              )}
            </div>
          )}
          <FarmDrawerCloseButton />
        </DrawerHeader>

        <div className={DRAWER_BODY}>
          {load.status === 'loading' && (
            <div className="flex flex-col gap-3" aria-busy="true" aria-label="Cargando la orden">
              <Skeleton className="h-28 w-full" />
              <Skeleton className="h-36 w-full" />
            </div>
          )}

          {load.status === 'error' && (
            <Alert variant="destructive" role="alert">
              <MdErrorOutline aria-hidden />
              <AlertDescription>{load.message}</AlertDescription>
            </Alert>
          )}

          {order && (
            <>
              <div className="grid gap-4 sm:grid-cols-[9rem_minmax(0,1fr)] sm:items-start">
                {hasFieldShape(order.lotBoundaryCoordinates) && order.lot && (
                  <figure className="flex flex-col gap-1.5">
                    <FieldShape
                      points={order.lotBoundaryCoordinates}
                      label={`Contorno de ${order.lot.name}`}
                      className="border-border bg-surface-sunken h-28 w-36 rounded-lg border p-2"
                    />
                    <figcaption className="text-caption text-muted-foreground">
                      {order.lot.name} · {numberLabel(order.lot.hectares)} ha
                    </figcaption>
                  </figure>
                )}
                <dl className="text-body-sm grid grid-cols-[8rem_minmax(0,1fr)] gap-x-3 gap-y-2 sm:col-start-2">
                  <dt className="text-muted-foreground">Lote</dt>
                  <dd>
                    {order.lot
                      ? `${order.lot.name} · ${numberLabel(order.lot.hectares)} ha`
                      : 'Todo el campo'}
                  </dd>
                  <dt className="text-muted-foreground">
                    {order.type === 'Task' ? 'Vence el' : 'Para el'}
                  </dt>
                  <dd className="tabular-nums">
                    {formatFullDate(order.plannedDate ?? order.date)}
                  </dd>
                  <dt className="text-muted-foreground">Responsable</dt>
                  <dd>
                    {order.assignee ? (
                      <>
                        {order.assignee.name}
                        <span className="text-muted-foreground">
                          {' · '}
                          {order.assignee.isExternal
                            ? 'de afuera del equipo'
                            : order.assignee.role
                              ? professionalRoleLabel(order.assignee.role)
                              : ''}
                        </span>
                      </>
                    ) : (
                      'Sin asignar'
                    )}
                  </dd>
                  <dt className="text-muted-foreground">La cargó</dt>
                  <dd>
                    {order.author.name}
                    <span className="text-muted-foreground">
                      {' · '}
                      {authorRoleLabel(order.author.role)}
                    </span>
                  </dd>
                  {order.notes && (
                    <>
                      <dt className="text-muted-foreground">Notas</dt>
                      <dd>{order.notes}</dd>
                    </>
                  )}
                </dl>
              </div>

              {order.inputs.length > 0 && (
                <section aria-labelledby="detail-inputs-title" className="flex flex-col gap-2">
                  <h3 id="detail-inputs-title" className="text-body text-foreground font-semibold">
                    Insumos
                  </h3>
                  <div className="border-border overflow-x-auto rounded-lg border">
                    <Table density="compact">
                      <TableHeader className="bg-surface-sunken">
                        <TableRow className="hover:bg-transparent">
                          <TableHead>Producto</TableHead>
                          <TableHead>Recomendado</TableHead>
                          <TableHead className="text-right">Total</TableHead>
                          {order.execution && <TableHead>Aplicado</TableHead>}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {order.inputs.map((input) => (
                          <TableRow key={input.id}>
                            <TableCell>
                              <span className="text-foreground block font-medium">
                                {input.productName}
                              </span>
                              <span className="text-caption text-muted-foreground block">
                                {INPUT_TYPE_LABEL[input.type]}
                              </span>
                            </TableCell>
                            <TableCell className="tabular-nums">
                              {doseLabel(input.dose, input.doseUnit)}
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                              {input.totalAmount !== null
                                ? totalLabel(input.totalAmount, input.totalUnit)
                                : '—'}
                            </TableCell>
                            {order.execution && (
                              <TableCell className="tabular-nums">
                                <span className="flex flex-wrap items-center gap-1.5">
                                  {input.appliedDose !== null
                                    ? `${doseLabel(input.appliedDose, input.doseUnit)}${
                                        input.appliedTotalAmount !== null
                                          ? ` · ${totalLabel(input.appliedTotalAmount, input.totalUnit)}`
                                          : ''
                                      }`
                                    : '—'}
                                  {input.deviatesFromRecommended && input.deviation !== null && (
                                    <Badge variant="warning">
                                      {deviationLabel(input.deviation)}
                                    </Badge>
                                  )}
                                </span>
                              </TableCell>
                            )}
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                  {order.lot && (
                    <p className="text-caption text-muted-foreground">
                      Total = dosis × las {numberLabel(order.lot.hectares)} ha declaradas del lote.
                    </p>
                  )}
                </section>
              )}

              {order.execution && (
                <section aria-labelledby="detail-exec-title" className="flex flex-col gap-2">
                  <h3 id="detail-exec-title" className="text-body text-foreground font-semibold">
                    Lo que se hizo
                  </h3>
                  <dl className="text-body-sm grid grid-cols-[8rem_minmax(0,1fr)] gap-x-3 gap-y-2">
                    <dt className="text-muted-foreground">Fecha real</dt>
                    <dd className="tabular-nums">{formatFullDate(order.execution.executedOn)}</dd>
                    <dt className="text-muted-foreground">Hectáreas</dt>
                    <dd className="flex flex-wrap items-center gap-1.5 tabular-nums">
                      {order.execution.executedHectares !== null
                        ? `${numberLabel(order.execution.executedHectares)}${
                            order.lot ? ` de ${numberLabel(order.lot.hectares)}` : ''
                          } ha`
                        : '—'}
                      {order.execution.hectaresDeviateFromPlanned &&
                        order.execution.hectaresDeviation !== null && (
                          <Badge variant="warning">
                            {deviationLabel(order.execution.hectaresDeviation)}
                          </Badge>
                        )}
                    </dd>
                    {order.execution.harvestedKg != null && (
                      <>
                        <dt className="text-muted-foreground">Producción</dt>
                        <dd className="tabular-nums">
                          {[
                            tonnesLabel(order.execution.harvestedKg),
                            order.execution.yieldKgPerHa != null &&
                              kgPerHaLabel(order.execution.yieldKgPerHa),
                            order.execution.moisturePercent != null &&
                              `${numberLabel(order.execution.moisturePercent)} % de humedad`,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </dd>
                      </>
                    )}
                    {order.execution.note && (
                      <>
                        <dt className="text-muted-foreground">Nota</dt>
                        <dd>{order.execution.note}</dd>
                      </>
                    )}
                  </dl>
                </section>
              )}

              {order.statusHistory.length > 0 && (
                <section aria-labelledby="detail-history-title" className="flex flex-col gap-2">
                  <h3 id="detail-history-title" className="text-body text-foreground font-semibold">
                    Historial
                  </h3>
                  <ol className="text-body-sm flex flex-col gap-1.5">
                    {order.statusHistory.map((step) => (
                      <li key={`${step.changedAt}-${step.toStatus}`} className="flex gap-3">
                        <span className="text-muted-foreground w-28 shrink-0 tabular-nums">
                          {HISTORY_TIME.format(new Date(step.changedAt)).replace('.', '')}
                        </span>
                        <span>
                          <span className="text-foreground font-semibold">
                            {ACTIVITY_STATUS_LABEL[step.toStatus]}
                          </span>
                          <span className="text-muted-foreground"> · {step.changedBy}</span>
                        </span>
                      </li>
                    ))}
                  </ol>
                </section>
              )}
            </>
          )}
        </div>

        {order && (
          <DrawerFooter className={`${DRAWER_FOOTER} sm:justify-between`}>
            <div className="flex flex-wrap gap-1">
              <Button
                variant="ghost"
                size="sm"
                render={<a href={workOrderPdfRoute(farmId, order.id)} download />}
              >
                <MdOutlineDownload data-icon="inline-start" aria-hidden />
                Descargar orden
              </Button>
              {order.isWorkOrder && canCreateOrders && !archived && (
                <Button type="button" variant="ghost" size="sm" onClick={() => onDuplicate(order)}>
                  <MdOutlineContentCopy data-icon="inline-start" aria-hidden />
                  Duplicar para otro lote
                </Button>
              )}
              {order.canEdit && (
                <Button type="button" variant="ghost" size="sm" onClick={() => onEdit(order)}>
                  <MdOutlineEdit data-icon="inline-start" aria-hidden />
                  Editar
                </Button>
              )}
            </div>
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              {order.canShare && order.isWorkOrder && (
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  disabled={sharing}
                  onClick={() => share(order)}
                >
                  {sharing ? (
                    <Spinner data-icon="inline-start" />
                  ) : (
                    <MdOutlineSend data-icon="inline-start" aria-hidden />
                  )}
                  Enviar por WhatsApp
                </Button>
              )}
              {open && order.canChangeStatus && order.type !== 'Task' && (
                <Button type="button" size="lg" onClick={() => onExecute(order)}>
                  Cargar lo ejecutado
                </Button>
              )}
              {open && order.canChangeStatus && order.type === 'Task' && (
                <Button type="button" size="lg" onClick={() => onComplete(order)}>
                  Marcar como hecha
                </Button>
              )}
            </div>
          </DrawerFooter>
        )}
      </div>
    </FarmDrawer>
  );
}

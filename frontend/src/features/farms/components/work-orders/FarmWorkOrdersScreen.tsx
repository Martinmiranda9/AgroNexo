'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  MdAdd,
  MdOutlineCalendarMonth,
  MdOutlineChecklist,
  MdOutlineInfo,
  MdOutlineTableRows,
} from 'react-icons/md';
import { updateFarmActivityStatusAction } from '@/core/actions/update-farm-activity-status.action';
import { deleteWorkOrderAction } from '@/core/actions/work-order.action';
import type {
  FarmActivity,
  FarmActivityStatus,
  FarmDashboard,
} from '@/core/models/farm-dashboard.model';
import { farmSectionRoute } from '@/shared/constants/routes';
import { Alert, AlertDescription } from '@/ui/components/Alert';
import { Button } from '@/ui/components/Button';
import { Card } from '@/ui/components/Card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/ui/components/Dialog';
import { StatStrip, StatStripItem } from '@/ui/components/StatStrip';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/ui/components/Tabs';
import { toast } from '@/ui/components/Toaster';
import { ACTIVITY_STATUS_LABEL, todayIso } from '../../lib/dashboard-view';
import {
  addDays,
  agendaDate,
  canCreateWorkOrders,
  weekStart,
  type WorkOrderPrefill,
} from '../../lib/work-order-view';
import { failureCopy } from '../dashboard/FormDrawer';
import FarmWorkspaceFrame, { type FrameAction } from '../workspace/FarmWorkspaceFrame';
import DuplicateWorkOrderDialog from './DuplicateWorkOrderDialog';
import ExecuteWorkOrderDrawer from './ExecuteWorkOrderDrawer';
import TaskDrawer from './TaskDrawer';
import WorkOrderDetailDrawer from './WorkOrderDetailDrawer';
import WorkOrderDrawer from './WorkOrderDrawer';
import WorkOrdersAgenda from './WorkOrdersAgenda';
import WorkOrdersTable from './WorkOrdersTable';

type Editor =
  | { kind: 'new-order'; prefill: WorkOrderPrefill | null }
  | { kind: 'edit-order'; order: FarmActivity }
  | { kind: 'new-task' }
  | { kind: 'edit-task'; task: FarmActivity }
  | null;

interface FarmWorkOrdersScreenProps {
  dashboard: FarmDashboard;
  /** Todas las de la campaña elegida, no un recorte: los conteos y la agenda salen de acá. */
  activities: FarmActivity[];
  /** Orden que se abre al entrar (`?orden=`). */
  initialOrderId: string | null;
  /** Orden de siembra prellenada desde el plan (`?desde-plan=`). */
  prefill: WorkOrderPrefill | null;
  toolbar?: ReactNode;
}

/**
 * Solapa Órdenes: quién hace qué, dónde, con qué y para cuándo. Arriba las cifras de la campaña; abajo la lista con
 * filtros o la agenda. Las órdenes agronómicas las crean el productor y el agrónomo; las tareas del equipo, cualquiera.
 * El detalle, la carga de lo ejecutado, la edición y la copia para otro lote se abren en paneles sobre la misma
 * pantalla.
 */
export default function FarmWorkOrdersScreen({
  dashboard,
  activities,
  initialOrderId,
  prefill,
  toolbar,
}: FarmWorkOrdersScreenProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { workspace } = dashboard;
  const archived = workspace.archivedAt !== null;
  const canCreateOrders = canCreateWorkOrders(workspace) && !archived;

  const [detailId, setDetailId] = useState<string | null>(initialOrderId);
  const [detailVersion, setDetailVersion] = useState(0);
  const [editor, setEditor] = useState<Editor>(
    prefill && canCreateOrders ? { kind: 'new-order', prefill } : null
  );
  const [executing, setExecuting] = useState<FarmActivity | null>(null);
  const [duplicating, setDuplicating] = useState<FarmActivity | null>(null);
  const [deleting, setDeleting] = useState<FarmActivity | null>(null);
  const [deletePending, setDeletePending] = useState(false);
  const [pendingId, setPendingId] = useState<string | null>(null);

  const refresh = () => {
    setDetailVersion((v) => v + 1);
    router.refresh();
  };

  /** Saca de la URL los parámetros que abren paneles (`orden`, `desde-plan`), así un refresco no los reabre. */
  const clearOpeners = () => {
    if (!searchParams.has('orden') && !searchParams.has('desde-plan')) return;
    const params = new URLSearchParams(searchParams.toString());
    params.delete('orden');
    params.delete('desde-plan');
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  const changeStatus = async (activity: FarmActivity, status: FarmActivityStatus) => {
    setPendingId(activity.id);
    const outcome = await updateFarmActivityStatusAction(workspace.farmId, activity.id, status);
    setPendingId(null);
    if (outcome.status === 'ok') {
      toast.success(`${activity.title}: ${ACTIVITY_STATUS_LABEL[status].toLowerCase()}`);
      refresh();
    } else {
      toast.error(failureCopy(outcome));
    }
  };

  const remove = async () => {
    if (!deleting) return;
    setDeletePending(true);
    const outcome = await deleteWorkOrderAction(workspace.farmId, deleting.id);
    setDeletePending(false);
    if (outcome.status === 'ok') {
      toast.success('Borraste la orden', { description: deleting.title });
      if (detailId === deleting.id) setDetailId(null);
      setDeleting(null);
      router.refresh();
    } else {
      toast.error(failureCopy(outcome));
    }
  };

  const edit = (activity: FarmActivity) => {
    setDetailId(null);
    setEditor(
      activity.type === 'Task'
        ? { kind: 'edit-task', task: activity }
        : { kind: 'edit-order', order: activity }
    );
  };

  const open = (activity: FarmActivity) => setDetailId(activity.id);

  // Cifras de la campaña: salen de todas las órdenes y tareas, no de una página.
  const today = todayIso();
  const monday = weekStart(today);
  const sunday = addDays(monday, 6);
  const count = (predicate: (a: FarmActivity) => boolean) => activities.filter(predicate).length;
  const openCount = count((a) => a.status !== 'Completed');

  // Una sola principal: "Nueva orden" para quien puede crearlas; si no, la tarea (que crea cualquiera del equipo).
  const newOrder: FrameAction = {
    label: 'Nueva orden',
    icon: <MdAdd data-icon="inline-start" size={18} aria-hidden />,
    onClick: () => setEditor({ kind: 'new-order', prefill: null }),
  };
  const newTask: FrameAction = {
    label: 'Nueva tarea',
    icon: <MdOutlineChecklist data-icon="inline-start" size={18} aria-hidden />,
    onClick: () => setEditor({ kind: 'new-task' }),
  };

  return (
    <FarmWorkspaceFrame
      workspace={workspace}
      campaigns={dashboard.campaigns}
      selectedCampaignId={dashboard.selectedCampaignId}
      section="workOrders"
      toolbar={toolbar}
      openOrderCount={openCount}
      primaryAction={canCreateOrders ? newOrder : newTask}
      secondaryAction={canCreateOrders ? newTask : undefined}
    >
      {!archived && !canCreateOrders && (
        <Alert>
          <MdOutlineInfo aria-hidden />
          <AlertDescription>
            Las órdenes agronómicas las crean el productor y el ingeniero agrónomo. Vos podés crear
            tareas y cambiar el estado de lo que tenés asignado.
          </AlertDescription>
        </Alert>
      )}

      {activities.length > 0 && (
        <StatStrip aria-label="Resumen de órdenes">
          <StatStripItem
            label="Pendientes"
            value={count((a) => a.status === 'Planned')}
            info="Órdenes y tareas de la campaña que todavía no empezaron."
          />
          <StatStripItem
            label="En proceso"
            value={count((a) => a.status === 'Started' || a.status === 'InProgress')}
            info="Incluye las que están en Inicio."
          />
          <StatStripItem
            label="Finalizadas"
            value={count((a) => a.status === 'Completed')}
            info="En la campaña elegida."
          />
          <StatStripItem
            label="Para esta semana"
            value={count(
              (a) => a.status !== 'Completed' && agendaDate(a) >= monday && agendaDate(a) <= sunday
            )}
            info="Sin finalizar, planificadas o con vencimiento de lunes a domingo."
          />
        </StatStrip>
      )}

      <Card className="flex min-w-0 flex-col gap-3 p-4">
        <Tabs defaultValue="list">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-body text-foreground font-semibold">Órdenes y tareas</h2>
            <TabsList aria-label="Vista">
              <TabsTrigger value="list" className="gap-1.5">
                <MdOutlineTableRows aria-hidden />
                Lista
              </TabsTrigger>
              <TabsTrigger value="agenda" className="gap-1.5">
                <MdOutlineCalendarMonth aria-hidden />
                Agenda
              </TabsTrigger>
            </TabsList>
          </div>
          <TabsContent value="list">
            <WorkOrdersTable
              activities={activities}
              lots={dashboard.lots}
              workspace={workspace}
              pendingId={pendingId}
              onOpen={open}
              onChangeStatus={changeStatus}
              onExecute={setExecuting}
              onDuplicate={canCreateOrders ? setDuplicating : undefined}
              onEdit={edit}
              onDelete={setDeleting}
              emptyAction={
                canCreateOrders && (
                  <div className="flex flex-wrap justify-center gap-2">
                    <Button
                      variant="outline"
                      render={
                        <Link
                          href={farmSectionRoute(
                            workspace.farmId,
                            'plan',
                            searchParams.get('campaign')
                          )}
                        />
                      }
                    >
                      Ir al plan de la campaña
                    </Button>
                    <Button
                      type="button"
                      onClick={() => setEditor({ kind: 'new-order', prefill: null })}
                    >
                      <MdAdd data-icon="inline-start" size={18} aria-hidden />
                      Nueva orden
                    </Button>
                  </div>
                )
              }
            />
          </TabsContent>
          <TabsContent value="agenda">
            <WorkOrdersAgenda activities={activities} workspace={workspace} onOpen={open} />
          </TabsContent>
        </Tabs>
      </Card>

      <WorkOrderDetailDrawer
        farmId={workspace.farmId}
        farmName={workspace.name}
        orderId={detailId}
        version={detailVersion}
        canCreateOrders={canCreateOrders}
        archived={archived}
        onClose={() => {
          setDetailId(null);
          clearOpeners();
        }}
        onExecute={(order) => {
          setDetailId(null);
          setExecuting(order);
        }}
        onEdit={edit}
        onDuplicate={setDuplicating}
        onComplete={(order) => changeStatus(order, 'Completed')}
      />

      <WorkOrderDrawer
        open={editor?.kind === 'new-order' || editor?.kind === 'edit-order'}
        farmId={workspace.farmId}
        workspace={workspace}
        lots={dashboard.lots}
        campaignId={dashboard.selectedCampaignId}
        order={editor?.kind === 'edit-order' ? editor.order : null}
        prefill={editor?.kind === 'new-order' ? editor.prefill : null}
        onClose={() => {
          setEditor(null);
          clearOpeners();
        }}
        onSaved={(order, created) => {
          setEditor(null);
          clearOpeners();
          toast.success(created ? 'Creaste la orden' : 'Guardaste los cambios', {
            description: order.title,
          });
          refresh();
        }}
      />

      <TaskDrawer
        open={editor?.kind === 'new-task' || editor?.kind === 'edit-task'}
        farmId={workspace.farmId}
        workspace={workspace}
        campaignId={dashboard.selectedCampaignId}
        task={editor?.kind === 'edit-task' ? editor.task : null}
        onClose={() => setEditor(null)}
        onSaved={(task, created) => {
          setEditor(null);
          toast.success(created ? 'Creaste la tarea' : 'Guardaste los cambios', {
            description: task.title,
          });
          refresh();
        }}
      />

      <ExecuteWorkOrderDrawer
        farmId={workspace.farmId}
        order={executing}
        lots={dashboard.lots}
        onClose={() => setExecuting(null)}
        onExecuted={(order) => {
          setExecuting(null);
          toast.success('La orden quedó finalizada', { description: order.title });
          setDetailId(order.id);
          refresh();
        }}
      />

      <DuplicateWorkOrderDialog
        farmId={workspace.farmId}
        order={duplicating}
        lots={dashboard.lots}
        onClose={() => setDuplicating(null)}
        onDuplicated={(copy) => {
          setDuplicating(null);
          toast.success(`Duplicaste la orden para ${copy.lot?.name ?? 'otro lote'}`);
          refresh();
        }}
      />

      <Dialog
        open={deleting !== null}
        onOpenChange={(next) => !deletePending && !next && setDeleting(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>¿Borrar la orden?</DialogTitle>
            <DialogDescription>
              {deleting?.title}: se borra con sus insumos y su historial. No se puede deshacer.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="lg"
              disabled={deletePending}
              onClick={() => setDeleting(null)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="lg"
              loading={deletePending}
              loadingText="Borrando…"
              onClick={remove}
            >
              Borrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </FarmWorkspaceFrame>
  );
}

'use client';

import { useState, type ReactNode } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { MdAdd, MdOutlineChecklist } from 'react-icons/md';
import type { FarmDashboard, Lot } from '@/core/models/farm-dashboard.model';
import type { GeoPoint } from '@/core/models/farm.model';
import type { FarmTaxEntity } from '@/core/models/tax-entity.model';
import { farmSectionRoute } from '@/shared/constants/routes';
import { Button } from '@/ui/components/Button';
import { toast } from '@/ui/components/Toaster';
import { canCreateWorkOrders } from '../../lib/work-order-view';
import TaxSummaryAlert from '../tax/TaxSummaryAlert';
import TaskDrawer from '../work-orders/TaskDrawer';
import WorkOrderDrawer from '../work-orders/WorkOrderDrawer';
import FarmWorkspaceFrame, { type FrameAction } from '../workspace/FarmWorkspaceFrame';
import CampaignHeroCard from './CampaignHeroCard';
import CropSurfaceCard from './CropSurfaceCard';
import FarmStatsCard from './FarmStatsCard';
import LaborProgressCard from './LaborProgressCard';
import LotDrawer, { type LotDrawerMode } from './LotDrawer';
import RecentActivityCard from './RecentActivityCard';

const NO_PERIMETER: GeoPoint[] = [];

interface FarmDashboardScreenProps {
  dashboard: FarmDashboard;
  /** "Buenos días", "Buenas tardes" o "Buenas noches". */
  greeting: string;
  /** Nombre de quien mira el tablero, para el saludo. */
  viewerFirstName: string;
  /** Avisos y ayuda del marco (los pasa la página): van junto a las acciones del encabezado. */
  toolbar?: ReactNode;
  /** El CUIT en peor estado fiscal, solo para el productor y el contador; en verde no se avisa. */
  taxAlert?: FarmTaxEntity | null;
}

/**
 * Solapa Resumen del campo, el tablero que ve todo el equipo, pensado para entrar sin scroll en escritorio: la campaña
 * en pine junto a las cuatro cifras del campo y, abajo, la actividad reciente al lado de la superficie por cultivo y
 * el avance de labores. El detalle de actividades, lotes y equipo está en sus solapas.
 */
export default function FarmDashboardScreen({
  dashboard,
  greeting,
  viewerFirstName,
  toolbar,
  taxAlert,
}: FarmDashboardScreenProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [creating, setCreating] = useState<'order' | 'task' | null>(null);
  const [lotMode, setLotMode] = useState<LotDrawerMode | null>(null);

  const { workspace } = dashboard;
  const archived = workspace.archivedAt !== null;
  const canManage = workspace.viewerRole === 'Owner' && !archived;
  const campaign = dashboard.campaigns.find((c) => c.id === dashboard.selectedCampaignId) ?? null;

  const onAddCrop =
    canManage && campaign ? (lot: Lot) => setLotMode({ kind: 'crop', lot }) : undefined;

  // Lo diario es una orden, con el mismo editor que la solapa Órdenes; quien no crea órdenes carga una tarea.
  const createsOrders = canCreateWorkOrders(workspace);
  const primaryAction: FrameAction = createsOrders
    ? {
        label: 'Nueva orden',
        icon: <MdAdd data-icon="inline-start" size={18} aria-hidden />,
        onClick: () => setCreating('order'),
      }
    : {
        label: 'Nueva tarea',
        icon: <MdOutlineChecklist data-icon="inline-start" size={18} aria-hidden />,
        onClick: () => setCreating('task'),
      };
  const saved = (message: string, title: string) => {
    setCreating(null);
    toast.success(message, { description: title });
    router.refresh();
  };

  return (
    <FarmWorkspaceFrame
      workspace={workspace}
      campaigns={dashboard.campaigns}
      selectedCampaignId={dashboard.selectedCampaignId}
      section="summary"
      greeting={viewerFirstName ? `${greeting}, ${viewerFirstName}` : greeting}
      toolbar={toolbar}
      primaryAction={primaryAction}
    >
      {taxAlert && (
        <TaxSummaryAlert
          farmId={workspace.farmId}
          taxEntity={taxAlert}
          campaignParam={searchParams.get('campaign')}
        />
      )}

      <FarmStatsCard dashboard={dashboard} />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <CampaignHeroCard dashboard={dashboard} />
        <LaborProgressCard
          laborProgress={dashboard.laborProgress}
          plannedLabel={dashboard.cropSurfaces.length > 0 ? 'con cultivo' : 'en lotes'}
        />
        <CropSurfaceCard dashboard={dashboard} onAddCrop={onAddCrop} />
      </div>

      <RecentActivityCard
        activities={dashboard.recentActivities}
        allHref={farmSectionRoute(workspace.farmId, 'workOrders', searchParams.get('campaign'))}
        emptyAction={
          !archived && (
            <Button type="button" variant="outline" onClick={primaryAction.onClick}>
              {primaryAction.icon}
              {createsOrders ? 'Crear la primera orden' : 'Crear la primera tarea'}
            </Button>
          )
        }
      />

      {createsOrders && (
        <WorkOrderDrawer
          open={creating === 'order'}
          farmId={workspace.farmId}
          workspace={workspace}
          lots={dashboard.lots}
          campaignId={dashboard.selectedCampaignId}
          order={null}
          prefill={null}
          onClose={() => setCreating(null)}
          onSaved={(order) => saved('Creaste la orden', order.title)}
        />
      )}
      <TaskDrawer
        open={creating === 'task'}
        farmId={workspace.farmId}
        workspace={workspace}
        campaignId={dashboard.selectedCampaignId}
        task={null}
        onClose={() => setCreating(null)}
        onSaved={(task) => saved('Creaste la tarea', task.title)}
      />

      {dashboard.canEditLots && (
        <LotDrawer
          mode={lotMode}
          farmId={workspace.farmId}
          campaign={campaign}
          perimeter={workspace.locationCoordinates ?? NO_PERIMETER}
          lots={dashboard.lots}
          farmHectares={workspace.totalHectares}
          canManageCrops={canManage}
          onClose={() => setLotMode(null)}
          onSaved={(message) => {
            setLotMode(null);
            toast.success(message);
            router.refresh();
          }}
        />
      )}
    </FarmWorkspaceFrame>
  );
}

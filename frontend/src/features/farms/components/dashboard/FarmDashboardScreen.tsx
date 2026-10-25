'use client';

import { useState, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { MdAdd, MdOutlinePersonAddAlt } from 'react-icons/md';
import { updateFarmActivityStatusAction } from '@/core/actions/update-farm-activity-status.action';
import type {
  FarmActivity,
  FarmActivityStatus,
  FarmDashboard,
  Lot,
} from '@/core/models/farm-dashboard.model';
import type { GeoPoint } from '@/core/models/farm.model';
import { Button } from '@/ui/components/Button';
import { toast } from '@/ui/components/Toaster';
import { ACTIVITY_STATUS_LABEL } from '../../lib/dashboard-view';
import InviteMembersDrawer from '../InviteMembersDrawer';
import ActivityTable from './ActivityTable';
import CampaignHeroCard from './CampaignHeroCard';
import CropSurfaceCard from './CropSurfaceCard';
import DashboardHeader from './DashboardHeader';
import FarmDetailCard from './FarmDetailCard';
import FarmStatsCard from './FarmStatsCard';
import { failureCopy } from './FormDrawer';
import LaborProgressCard from './LaborProgressCard';
import LotDetailsDialog from './LotDetailsDialog';
import LotDrawer, { type LotDrawerMode } from './LotDrawer';
import NewActivityDrawer from './NewActivityDrawer';
import LotsTable from './LotsTable';
import NewCampaignDrawer from './NewCampaignDrawer';
import TeamList from './TeamList';

type Panel = 'activity' | 'campaign' | 'invite' | null;

const NO_PERIMETER: GeoPoint[] = [];

interface FarmDashboardScreenProps {
  dashboard: FarmDashboard;
  /** "Buenos días", "Buenas tardes" o "Buenas noches". */
  greeting: string;
  /** Nombre de quien mira el tablero, para el saludo. */
  viewerFirstName: string;
  /** Hoy, "23 de octubre 2026". */
  todayLabel: string;
  /** Avisos y ayuda del marco (los pasa la página): van en la fila del saludo. */
  toolbar?: ReactNode;
}

/**
 * Tablero compartido del campo, con la disposición de la referencia Careflow y pensado para entrar sin scroll en
 * escritorio: el saludo con la fecha y el botón principal; la campaña en pine junto a las cuatro cifras del campo; y
 * abajo la card con pestañas (actividad, lotes y equipo) al lado de la superficie por cultivo y el avance de labores.
 * Lo ve igual todo el equipo; el productor además arma campañas, lotes e invitaciones.
 */
export default function FarmDashboardScreen({
  dashboard,
  greeting,
  viewerFirstName,
  todayLabel,
  toolbar,
}: FarmDashboardScreenProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [panel, setPanel] = useState<Panel>(null);
  const [lotMode, setLotMode] = useState<LotDrawerMode | null>(null);
  const [viewedLot, setViewedLot] = useState<Lot | null>(null);
  const [pendingActivity, setPendingActivity] = useState<string | null>(null);

  const { workspace } = dashboard;
  const isOwner = workspace.viewerRole === 'Owner';
  const archived = workspace.archivedAt !== null;
  const canManage = isOwner && !archived;
  const campaign = dashboard.campaigns.find((c) => c.id === dashboard.selectedCampaignId) ?? null;

  const close = () => setPanel(null);

  const selectCampaign = (campaignId: string) =>
    router.push(`${pathname}?campaign=${encodeURIComponent(campaignId)}`, { scroll: false });

  const changeStatus = async (activity: FarmActivity, status: FarmActivityStatus) => {
    setPendingActivity(activity.id);
    const outcome = await updateFarmActivityStatusAction(workspace.farmId, activity.id, status);
    setPendingActivity(null);

    if (outcome.status === 'ok') {
      toast.success(`${activity.title}: ${ACTIVITY_STATUS_LABEL[status].toLowerCase()}`);
      router.refresh();
    } else {
      toast.error(failureCopy(outcome));
    }
  };

  const changeStatusMany = async (activities: FarmActivity[], status: FarmActivityStatus) => {
    if (activities.length === 0) return;
    const outcomes = await Promise.all(
      activities.map((activity) =>
        updateFarmActivityStatusAction(workspace.farmId, activity.id, status)
      )
    );
    const failed = outcomes.filter((outcome) => outcome.status !== 'ok');
    const done = outcomes.length - failed.length;

    if (done > 0) {
      toast.success(
        `${done === 1 ? '1 actividad pasó' : `${done} actividades pasaron`} a ${ACTIVITY_STATUS_LABEL[status].toLowerCase()}`
      );
      router.refresh();
    }
    const firstFailure = failed[0];
    if (firstFailure) toast.error(failureCopy(firstFailure));
  };

  const onAddCrop =
    canManage && campaign ? (lot: Lot) => setLotMode({ kind: 'crop', lot }) : undefined;

  return (
    <div className="flex flex-col gap-4 pt-5 pb-6 lg:pt-4 lg:pb-0">
      <DashboardHeader
        greeting={greeting}
        firstName={viewerFirstName}
        workspace={workspace}
        archived={archived}
        todayLabel={todayLabel}
        toolbar={toolbar}
        onNewActivity={archived ? undefined : () => setPanel('activity')}
      />

      <div className="grid gap-4 lg:grid-cols-[2fr_3fr]">
        <CampaignHeroCard
          dashboard={dashboard}
          canManage={canManage}
          onSelectCampaign={selectCampaign}
          onNewCampaign={() => setPanel('campaign')}
        />
        <FarmStatsCard dashboard={dashboard} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start">
        <FarmDetailCard
          activityCount={dashboard.recentActivities.length}
          lotCount={dashboard.lots.length}
          peopleCount={workspace.members.length + 1}
          activity={
            <ActivityTable
              activities={dashboard.recentActivities}
              pendingId={pendingActivity}
              onChangeStatus={changeStatus}
              onChangeStatusMany={changeStatusMany}
              emptyAction={
                !archived && (
                  <Button type="button" variant="outline" onClick={() => setPanel('activity')}>
                    <MdAdd data-icon="inline-start" size={18} aria-hidden />
                    Registrar la primera
                  </Button>
                )
              }
            />
          }
          lots={
            <LotsTable
              lots={dashboard.lots}
              campaignId={dashboard.selectedCampaignId}
              campaignName={campaign?.name ?? null}
              lotHectares={dashboard.kpis.lotHectares}
              onNewLot={dashboard.canEditLots ? () => setLotMode({ kind: 'new' }) : undefined}
              onAddCrop={onAddCrop}
              onViewLot={setViewedLot}
            />
          }
          team={
            <TeamList
              producerName={workspace.producerName}
              members={workspace.members}
              producerContact={workspace.producerContact}
              action={
                canManage && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setPanel('invite')}
                  >
                    <MdOutlinePersonAddAlt data-icon="inline-start" aria-hidden />
                    Invitar
                  </Button>
                )
              }
            />
          }
        />
        <div className="flex min-w-0 flex-col gap-4">
          <CropSurfaceCard dashboard={dashboard} onAddCrop={onAddCrop} />
          <LaborProgressCard
            laborProgress={dashboard.laborProgress}
            plannedLabel={dashboard.cropSurfaces.length > 0 ? 'con cultivo' : 'en lotes'}
          />
        </div>
      </div>

      <NewActivityDrawer
        open={panel === 'activity'}
        farmId={workspace.farmId}
        lots={dashboard.lots}
        onClose={close}
        onCreated={(activity) => {
          close();
          toast.success('Registraste la actividad', { description: activity.title });
          router.refresh();
        }}
      />

      <LotDetailsDialog
        lot={viewedLot}
        lots={dashboard.lots}
        perimeter={workspace.locationCoordinates ?? NO_PERIMETER}
        campaignId={dashboard.selectedCampaignId}
        onClose={() => setViewedLot(null)}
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

      {isOwner && (
        <>
          <NewCampaignDrawer
            open={panel === 'campaign'}
            farmId={workspace.farmId}
            onClose={close}
            onCreated={(created) => {
              close();
              toast.success(`Creaste la campaña ${created.name}`);
              selectCampaign(created.id);
              router.refresh();
            }}
          />
          <InviteMembersDrawer
            target={panel === 'invite' ? { farmId: workspace.farmId, name: workspace.name } : null}
            onClose={() => {
              close();
              router.refresh();
            }}
          />
        </>
      )}
    </div>
  );
}

'use client';

import { useState, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import {
  MdAdd,
  MdOutlineCalendarMonth,
  MdOutlineContentCopy,
  MdOutlineGrass,
  MdOutlineInfo,
  MdOutlineTableRows,
} from 'react-icons/md';
import type {
  CampaignPlan,
  CampaignPlanLot,
  CampaignPlanProgress,
} from '@/core/models/campaign-plan.model';
import type { FarmDashboard } from '@/core/models/farm-dashboard.model';
import { farmSectionRoute } from '@/shared/constants/routes';
import { Alert, AlertDescription } from '@/ui/components/Alert';
import { Button } from '@/ui/components/Button';
import { Card } from '@/ui/components/Card';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/ui/components/Empty';
import { Skeleton } from '@/ui/components/Skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/ui/components/Tabs';
import { toast } from '@/ui/components/Toaster';
import { hasPlannedEntries, previousCampaign } from '../../lib/plan-view';
import FarmWorkspaceFrame, { useFarmWorkspace } from '../workspace/FarmWorkspaceFrame';
import CopyPlanDialog from './CopyPlanDialog';
import PlanEntryDrawer, { type PlanEntryDrawerMode } from './PlanEntryDrawer';
import PlanProgressCard from './PlanProgressCard';
import PlanTable from './PlanTable';

// El gráfico (recharts) se carga solo cuando se abre el calendario.
const PlanCalendar = dynamic(() => import('./PlanCalendar'), {
  ssr: false,
  loading: () => <Skeleton className="h-80 w-full rounded-xl" />,
});

/** Sin campañas todavía: el productor la crea desde acá; el resto espera a que la cree. */
function NoCampaign() {
  const { openNewCampaign } = useFarmWorkspace();

  return (
    <Card className="p-4">
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <MdOutlineGrass aria-hidden />
          </EmptyMedia>
          <EmptyTitle>Todavía no hay campañas</EmptyTitle>
          <EmptyDescription>
            {openNewCampaign
              ? 'Creá la campaña para cargar qué se siembra en cada lote.'
              : 'Cuando el productor cree la campaña, vas a ver el plan acá.'}
          </EmptyDescription>
        </EmptyHeader>
        {openNewCampaign && (
          <EmptyContent>
            <Button type="button" onClick={openNewCampaign}>
              <MdAdd data-icon="inline-start" size={18} aria-hidden />
              Nueva campaña
            </Button>
          </EmptyContent>
        )}
      </Empty>
    </Card>
  );
}

interface FarmPlanScreenProps {
  dashboard: FarmDashboard;
  /** `null` si el campo no tiene campañas. */
  plan: CampaignPlan | null;
  progress: CampaignPlanProgress | null;
  toolbar?: ReactNode;
}

/**
 * Solapa Campaña: el plan por lote de la campaña elegida (cultivo de primera y de segunda, variedad, densidad, ha y
 * fecha planificadas) contra lo sembrado, en tabla o en calendario. Lo cargan el productor y el agrónomo del equipo; el
 * resto lo ve. "Usar … como base" copia la campaña anterior con la rotación sugerida.
 */
export default function FarmPlanScreen({
  dashboard,
  plan,
  progress,
  toolbar,
}: FarmPlanScreenProps) {
  const router = useRouter();
  const [drawer, setDrawer] = useState<PlanEntryDrawerMode | null>(null);
  const [copying, setCopying] = useState(false);

  const { workspace } = dashboard;
  const campaign = dashboard.campaigns.find((c) => c.id === dashboard.selectedCampaignId) ?? null;
  const previous = previousCampaign(dashboard.campaigns, campaign);
  const canEdit = plan?.canEdit ?? false;
  const planned = plan ? hasPlannedEntries(plan) : false;

  const saved = (message: string) => {
    setDrawer(null);
    setCopying(false);
    toast.success(message);
    router.refresh();
  };

  const planLot = canEdit ? (lot: CampaignPlanLot) => setDrawer({ kind: 'new', lot }) : undefined;
  const newEntry = () => setDrawer({ kind: 'new', lot: null });
  const canPlan = canEdit && (plan?.lots.length ?? 0) > 0;

  const copyButton = previous && canEdit && (
    <Button type="button" variant="outline" onClick={() => setCopying(true)}>
      <MdOutlineContentCopy data-icon="inline-start" size={18} aria-hidden />
      Usar {previous.name} como base
    </Button>
  );

  return (
    <FarmWorkspaceFrame
      workspace={workspace}
      campaigns={dashboard.campaigns}
      selectedCampaignId={dashboard.selectedCampaignId}
      section="plan"
      toolbar={toolbar}
      primaryAction={
        canPlan
          ? {
              label: 'Planificar cultivo',
              icon: <MdAdd data-icon="inline-start" size={18} aria-hidden />,
              onClick: newEntry,
            }
          : undefined
      }
      secondaryAction={
        canPlan && planned && previous
          ? {
              label: `Usar ${previous.name} como base`,
              icon: <MdOutlineContentCopy data-icon="inline-start" size={18} aria-hidden />,
              onClick: () => setCopying(true),
            }
          : undefined
      }
    >
      {plan && !canEdit && (
        <Alert variant="info">
          <MdOutlineInfo aria-hidden />
          <AlertDescription>
            Ves el plan de la campaña. Lo cargan el productor y el ingeniero agrónomo.
          </AlertDescription>
        </Alert>
      )}

      {!plan || !campaign ? (
        <NoCampaign />
      ) : plan.lots.length === 0 ? (
        <Card className="p-4">
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <MdOutlineGrass aria-hidden />
              </EmptyMedia>
              <EmptyTitle>El campo todavía no tiene lotes</EmptyTitle>
              <EmptyDescription>
                El plan se arma por lote: cargá los lotes en la solapa Lotes.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        </Card>
      ) : !planned ? (
        <Card className="p-4">
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <MdOutlineGrass aria-hidden />
              </EmptyMedia>
              <EmptyTitle>La campaña {plan.campaignName} no tiene plan</EmptyTitle>
              <EmptyDescription>
                {canEdit
                  ? previous
                    ? `Cargá qué se siembra en cada lote, o arrancá con lo de la campaña ${previous.name}.`
                    : 'Cargá qué se siembra en cada lote.'
                  : 'Cuando el productor o el agrónomo lo carguen, lo vas a ver acá.'}
              </EmptyDescription>
            </EmptyHeader>
            {canEdit && previous && <EmptyContent>{copyButton}</EmptyContent>}
          </Empty>
        </Card>
      ) : (
        <>
          {progress && <PlanProgressCard plan={plan} progress={progress} />}

          <Card className="flex min-w-0 flex-col gap-3 p-4">
            <Tabs defaultValue="table">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-body text-foreground font-semibold">Plan por lote</h2>
                <TabsList aria-label="Vista del plan">
                  <TabsTrigger value="table" className="gap-1.5">
                    <MdOutlineTableRows aria-hidden />
                    Tabla
                  </TabsTrigger>
                  <TabsTrigger value="calendar" className="gap-1.5">
                    <MdOutlineCalendarMonth aria-hidden />
                    Calendario
                  </TabsTrigger>
                </TabsList>
              </div>
              <TabsContent value="table">
                <PlanTable
                  plan={plan}
                  onEdit={
                    canEdit ? (lot, entry) => setDrawer({ kind: 'edit', lot, entry }) : undefined
                  }
                  onPlanLot={planLot}
                  orderHref={
                    canEdit
                      ? (entry) =>
                          `${farmSectionRoute(workspace.farmId, 'workOrders', plan.campaignId)}&desde-plan=${entry.id}`
                      : undefined
                  }
                />
              </TabsContent>
              <TabsContent value="calendar">
                <PlanCalendar plan={plan} campaign={campaign} />
              </TabsContent>
            </Tabs>
          </Card>
        </>
      )}

      {plan && canEdit && (
        <PlanEntryDrawer
          mode={drawer}
          farmId={workspace.farmId}
          plan={plan}
          onClose={() => setDrawer(null)}
          onSaved={saved}
        />
      )}

      {plan && canEdit && previous && (
        <CopyPlanDialog
          open={copying}
          farmId={workspace.farmId}
          campaignId={plan.campaignId}
          campaignName={plan.campaignName}
          sourceName={previous.name}
          onClose={() => setCopying(false)}
          onCopied={saved}
        />
      )}
    </FarmWorkspaceFrame>
  );
}

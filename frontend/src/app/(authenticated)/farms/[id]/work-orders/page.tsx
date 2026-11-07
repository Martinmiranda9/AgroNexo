import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { getCampaignPlanAction } from '@/core/actions/campaign-plan.action';
import { getFarmActivitiesAction } from '@/core/actions/get-farm-activities.action';
import { HeaderActions } from '@/features/app-shell';
import BackendUnavailable from '@/features/auth/components/BackendUnavailable';
import { FarmSectionLayout, FarmWorkOrdersScreen } from '@/features/farms';
import { sowingOrderFromPlan, type WorkOrderPrefill } from '@/features/farms/lib/work-order-view';
import { loadFarmWorkspace } from '@/features/farms/server/load-farm-workspace';
import { ROUTES } from '@/shared/constants/routes';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Órdenes del campo' };

interface FarmWorkOrdersPageProps {
  params: Promise<{ id: string }>;
  /** `orden`: abre el detalle de esa orden. `desde-plan`: abre una orden de siembra prellenada con ese cultivo del plan. */
  searchParams: Promise<{ campaign?: string; orden?: string; 'desde-plan'?: string }>;
}

/** Solapa Órdenes de un campo: órdenes de trabajo y tareas del equipo de la campaña elegida, en lista o en agenda. */
export default async function FarmWorkOrdersPage({
  params,
  searchParams,
}: FarmWorkOrdersPageProps) {
  const [{ id }, query] = await Promise.all([params, searchParams]);

  const load = await loadFarmWorkspace(id, query.campaign);
  if (load.status === 'backend-unavailable') return <BackendUnavailable />;

  // La campaña es la que eligió el backend para el tablero, así coincide con el resto de las solapas.
  const campaignId = load.status === 'ok' ? load.dashboard.selectedCampaignId : null;
  const activities = load.status === 'ok' ? await getFarmActivitiesAction(id, campaignId) : null;
  if (activities?.status === 'unauthorized') redirect(ROUTES.login);
  if (activities?.status === 'not-found') notFound();

  if (load.status === 'error' || activities?.status !== 'ok') {
    return <FarmSectionLayout user={load.user} farmId={id} section="workOrders" />;
  }

  const fromPlan = query['desde-plan'];
  const prefill = fromPlan && campaignId ? await planPrefill(id, campaignId, fromPlan) : null;

  return (
    <FarmSectionLayout user={load.user} farmId={id} section="workOrders">
      <FarmWorkOrdersScreen
        dashboard={load.dashboard}
        activities={activities.activities}
        initialOrderId={query.orden ?? null}
        prefill={prefill}
        toolbar={<HeaderActions />}
      />
    </FarmSectionLayout>
  );
}

/**
 * "Crear orden" desde el plan: se busca el cultivo en el plan de la campaña para prellenar la orden de siembra. Si el
 * cultivo aparece en más de un lote, gana el último.
 */
async function planPrefill(
  farmId: string,
  campaignId: string,
  lotCropId: string
): Promise<WorkOrderPrefill | null> {
  const plan = await getCampaignPlanAction(farmId, campaignId);
  if (plan.status !== 'ok') return null;

  let prefill: WorkOrderPrefill | null = null;
  for (const lot of plan.plan.lots) {
    const entry = lot.entries.find((e) => e.id === lotCropId);
    if (entry) prefill = sowingOrderFromPlan(lot, entry);
  }
  return prefill;
}

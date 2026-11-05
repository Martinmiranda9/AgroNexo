import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { getCampaignPlanAction } from '@/core/actions/campaign-plan.action';
import { HeaderActions } from '@/features/app-shell';
import BackendUnavailable from '@/features/auth/components/BackendUnavailable';
import { FarmPlanScreen, FarmSectionLayout } from '@/features/farms';
import { loadFarmWorkspace } from '@/features/farms/server/load-farm-workspace';
import { ROUTES } from '@/shared/constants/routes';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Plan de la campaña' };

interface FarmPlanPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ campaign?: string }>;
}

/** Solapa Campaña de un campo: el plan por lote de la campaña elegida y cuánto se sembró contra él. */
export default async function FarmPlanPage({ params, searchParams }: FarmPlanPageProps) {
  const [{ id }, { campaign }] = await Promise.all([params, searchParams]);

  const load = await loadFarmWorkspace(id, campaign);
  if (load.status === 'backend-unavailable') return <BackendUnavailable />;

  // La campaña es la que eligió el backend para el tablero, así coincide con el resto de las solapas.
  const campaignId = load.status === 'ok' ? load.dashboard.selectedCampaignId : null;
  const plan = campaignId ? await getCampaignPlanAction(id, campaignId) : null;
  if (plan?.status === 'unauthorized') redirect(ROUTES.login);
  if (plan?.status === 'not-found') notFound();

  return (
    <FarmSectionLayout user={load.user} farmId={id} section="plan">
      {load.status === 'ok' && (!plan || plan.status === 'ok') && (
        <FarmPlanScreen
          dashboard={load.dashboard}
          plan={plan?.status === 'ok' ? plan.plan : null}
          progress={plan?.status === 'ok' ? plan.progress : null}
          toolbar={<HeaderActions />}
        />
      )}
    </FarmSectionLayout>
  );
}

import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { getCampaignHarvestAction } from '@/core/actions/harvest.action';
import { HeaderActions } from '@/features/app-shell';
import BackendUnavailable from '@/features/auth/components/BackendUnavailable';
import { FarmHarvestScreen, FarmSectionLayout } from '@/features/farms';
import { loadFarmWorkspace } from '@/features/farms/server/load-farm-workspace';
import { ROUTES } from '@/shared/constants/routes';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Cosecha' };

interface FarmHarvestPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ campaign?: string }>;
}

/** Solapa Cosecha de un campo: el rinde por lote de la campaña elegida, contra el rinde esperado. */
export default async function FarmHarvestPage({ params, searchParams }: FarmHarvestPageProps) {
  const [{ id }, { campaign }] = await Promise.all([params, searchParams]);

  const load = await loadFarmWorkspace(id, campaign);
  if (load.status === 'backend-unavailable') return <BackendUnavailable />;

  // La campaña es la que eligió el backend para el tablero, así coincide con el resto de las solapas.
  const campaignId = load.status === 'ok' ? load.dashboard.selectedCampaignId : null;
  const harvest = campaignId ? await getCampaignHarvestAction(id, campaignId) : null;
  if (harvest?.status === 'unauthorized') redirect(ROUTES.login);
  if (harvest?.status === 'not-found') notFound();
  if (harvest?.status === 'unavailable') return <BackendUnavailable />;

  return (
    <FarmSectionLayout user={load.user} farmId={id} section="harvest">
      {load.status === 'ok' && (
        <FarmHarvestScreen
          dashboard={load.dashboard}
          harvest={harvest?.status === 'ok' ? harvest.harvest : null}
          toolbar={<HeaderActions />}
        />
      )}
    </FarmSectionLayout>
  );
}

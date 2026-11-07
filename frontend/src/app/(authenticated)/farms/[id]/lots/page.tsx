import type { Metadata } from 'next';
import { HeaderActions } from '@/features/app-shell';
import BackendUnavailable from '@/features/auth/components/BackendUnavailable';
import { FarmSectionLayout, FarmLotsScreen } from '@/features/farms';
import { loadFarmWorkspace } from '@/features/farms/server/load-farm-workspace';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Lotes del campo' };

interface FarmLotsPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ campaign?: string }>;
}

/** Solapa Lotes de un campo: el mapa y la lista de lotes con el cultivo de la campaña elegida. */
export default async function FarmLotsPage({ params, searchParams }: FarmLotsPageProps) {
  const [{ id }, { campaign }] = await Promise.all([params, searchParams]);

  const load = await loadFarmWorkspace(id, campaign);
  if (load.status === 'backend-unavailable') return <BackendUnavailable />;

  return (
    <FarmSectionLayout user={load.user} farmId={id} section="lots">
      {load.status === 'ok' && (
        <FarmLotsScreen dashboard={load.dashboard} toolbar={<HeaderActions />} />
      )}
    </FarmSectionLayout>
  );
}

import type { Metadata } from 'next';
import { HeaderActions } from '@/features/app-shell';
import BackendUnavailable from '@/features/auth/components/BackendUnavailable';
import { FarmSectionLayout, FarmTeamScreen } from '@/features/farms';
import { loadFarmWorkspace } from '@/features/farms/server/load-farm-workspace';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Equipo del campo' };

interface FarmTeamPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ campaign?: string }>;
}

/** Solapa Equipo de un campo: el productor y los profesionales que trabajan en él. */
export default async function FarmTeamPage({ params, searchParams }: FarmTeamPageProps) {
  const [{ id }, { campaign }] = await Promise.all([params, searchParams]);

  const load = await loadFarmWorkspace(id, campaign);
  if (load.status === 'backend-unavailable') return <BackendUnavailable />;

  return (
    <FarmSectionLayout user={load.user} farmId={id} section="team">
      {load.status === 'ok' && (
        <FarmTeamScreen dashboard={load.dashboard} toolbar={<HeaderActions />} />
      )}
    </FarmSectionLayout>
  );
}

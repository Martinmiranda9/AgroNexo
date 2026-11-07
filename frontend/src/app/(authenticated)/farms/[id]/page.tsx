import type { Metadata } from 'next';
import { HeaderActions } from '@/features/app-shell';
import BackendUnavailable from '@/features/auth/components/BackendUnavailable';
import { FarmDashboardScreen, FarmSectionLayout, greetingFor } from '@/features/farms';
import { loadFarmWorkspace } from '@/features/farms/server/load-farm-workspace';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Resumen del campo' };

interface FarmPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ campaign?: string }>;
}

/**
 * Solapa Resumen de un campo: el tablero, el mismo para el productor dueño y para los profesionales del equipo. Quien
 * no tiene acceso ve "no encontrado" (lo resuelve `loadFarmWorkspace`).
 */
export default async function FarmPage({ params, searchParams }: FarmPageProps) {
  const [{ id }, { campaign }] = await Promise.all([params, searchParams]);

  const load = await loadFarmWorkspace(id, campaign);
  if (load.status === 'backend-unavailable') return <BackendUnavailable />;

  return (
    <FarmSectionLayout user={load.user} farmId={id} section="summary">
      {load.status === 'ok' && (
        <FarmDashboardScreen
          dashboard={load.dashboard}
          greeting={greetingFor(new Date())}
          viewerFirstName={load.user.firstName}
          toolbar={<HeaderActions />}
        />
      )}
    </FarmSectionLayout>
  );
}

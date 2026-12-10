import { professionalRoleOf } from '@/core/models/identity.model';
import { redirect } from 'next/navigation';
import { getWorkspacesAction } from '@/core/actions/get-workspaces.action';
import { fetchCurrentUser, getSessionUser } from '@/core/auth/server';
import { AppLayout, HeaderActions } from '@/features/app-shell';
import BackendUnavailable from '@/features/auth/components/BackendUnavailable';
import { FarmsError, FarmsScreen } from '@/features/farms';
import { ROUTES } from '@/shared/constants/routes';

export const dynamic = 'force-dynamic';

/**
 * Campos. El productor ve los suyos, los crea y suma a su equipo; el profesional ve los campos donde lo sumaron.
 * El backend acota la lista al usuario (`GET /api/v1/workspaces`).
 */
export default async function FarmsPage({
  searchParams,
}: {
  searchParams: Promise<{ nuevo?: string }>;
}) {
  const { nuevo } = await searchParams;
  const sessionUser = await getSessionUser();
  if (!sessionUser) redirect(ROUTES.login);

  // El estado del usuario y sus campos solo necesitan el token: van en paralelo.
  const [current, result] = await Promise.all([fetchCurrentUser(), getWorkspacesAction()]);
  if (current.status === 'unavailable') return <BackendUnavailable />;
  if (current.status === 'not-registered') redirect(ROUTES.onboarding);

  const viewer = current.user.userType;
  if (viewer !== 'Producer' && viewer !== 'Professional') redirect(ROUTES.dashboard);

  if (result.status === 'unauthorized') redirect(ROUTES.login);

  // Avisos y ayuda van en la fila del título, como en el tablero, no en una barra aparte.
  return (
    <AppLayout
      user={{
        firstName: current.user.firstName ?? sessionUser.firstName ?? '',
        lastName: sessionUser.lastName ?? '',
        role: viewer,
        publicId: current.user.publicId ?? null,
        professionalRole: professionalRoleOf(current.user.professionalRole),
        avatarUrl: sessionUser.picture,
      }}
      desktopHeader={false}
    >
      {result.status === 'ok' ? (
        <main>
          <FarmsScreen
            workspaces={result.workspaces}
            viewer={viewer}
            startCreating={nuevo === '1'}
            toolbar={<HeaderActions />}
          />
        </main>
      ) : (
        // La sesión está bien pero la lista no llegó: el error va dentro del marco, con reintentar.
        <main>
          <FarmsError viewer={viewer} toolbar={<HeaderActions />} />
        </main>
      )}
    </AppLayout>
  );
}

import { notFound, redirect } from 'next/navigation';
import { getFarmDashboardAction } from '@/core/actions/get-farm-dashboard.action';
import { fetchCurrentUser, getSessionUser } from '@/core/auth/server';
import { AppLayout, HeaderActions, type AppUser } from '@/features/app-shell';
import BackendUnavailable from '@/features/auth/components/BackendUnavailable';
import {
  FarmDashboardError,
  FarmDashboardScreen,
  greetingFor,
  todayLongLabel,
} from '@/features/farms';
import { ROUTES } from '@/shared/constants/routes';

export const dynamic = 'force-dynamic';

interface FarmPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ campaign?: string }>;
}

/**
 * Tablero de un campo, el mismo para el productor dueño y para los profesionales del equipo. Quien no tiene acceso ve
 * "no encontrado": el backend responde 404 para no revelar que el campo existe.
 */
export default async function FarmPage({ params, searchParams }: FarmPageProps) {
  const [{ id }, { campaign }] = await Promise.all([params, searchParams]);

  const sessionUser = await getSessionUser();
  if (!sessionUser) redirect(ROUTES.login);

  // El estado del usuario y el tablero solo necesitan el token: van en paralelo.
  const [current, result] = await Promise.all([
    fetchCurrentUser(),
    getFarmDashboardAction(id, campaign),
  ]);
  if (current.status === 'unavailable') return <BackendUnavailable />;
  if (current.status === 'not-registered') redirect(ROUTES.onboarding);

  const viewer = current.user.userType;
  if (viewer !== 'Producer' && viewer !== 'Professional') redirect(ROUTES.dashboard);

  if (result.status === 'unauthorized') redirect(ROUTES.login);
  if (result.status === 'not-found') notFound();

  const user: AppUser = {
    firstName: current.user.firstName ?? sessionUser.firstName ?? '',
    lastName: sessionUser.lastName ?? '',
    role: viewer,
    publicId: current.user.publicId ?? null,
    avatarUrl: sessionUser.picture,
  };

  // La sesión está bien pero el tablero no llegó: el error va dentro del marco, con reintentar.
  if (result.status !== 'ok') {
    return (
      <AppLayout user={user}>
        <FarmDashboardError />
      </AppLayout>
    );
  }

  // Avisos y ayuda van en la fila del saludo del tablero, no en una barra aparte.
  return (
    <AppLayout user={user} desktopHeader={false}>
      {/* Tablero a todo el ancho: con muchas cards, centrarlo en 1280 px dejaba los costados vacíos. */}
      <main>
        <FarmDashboardScreen
          dashboard={result.dashboard}
          greeting={greetingFor(new Date())}
          viewerFirstName={user.firstName}
          todayLabel={todayLongLabel()}
          toolbar={<HeaderActions />}
        />
      </main>
    </AppLayout>
  );
}

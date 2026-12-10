import { professionalRoleOf } from '@/core/models/identity.model';
import { notFound, redirect } from 'next/navigation';
import { getFarmDashboardAction } from '@/core/actions/get-farm-dashboard.action';
import { fetchCurrentUser, getSessionUser } from '@/core/auth/server';
import type { FarmDashboard } from '@/core/models/farm-dashboard.model';
import type { AppUser } from '@/features/app-shell';
import { ROUTES } from '@/shared/constants/routes';

export type FarmWorkspaceLoad =
  | { status: 'ok'; user: AppUser; dashboard: FarmDashboard }
  /** La sesión está bien pero el campo no llegó: el error va dentro del marco, con reintentar. */
  | { status: 'error'; user: AppUser }
  /** El backend no responde ni para saber quién es el usuario. */
  | { status: 'backend-unavailable' };

/**
 * Lo que necesita cualquier solapa de un campo: quién mira y el tablero del campo con la campaña de la URL (sin ella,
 * la que elige el backend). Quien no tiene acceso ve "no encontrado": el backend responde 404 para no revelar que el
 * campo existe. Las redirecciones (login, onboarding) salen de acá.
 */
export async function loadFarmWorkspace(
  farmId: string,
  campaignId?: string
): Promise<FarmWorkspaceLoad> {
  const sessionUser = await getSessionUser();
  if (!sessionUser) redirect(ROUTES.login);

  // El estado del usuario y el tablero solo necesitan el token: van en paralelo.
  const [current, result] = await Promise.all([
    fetchCurrentUser(),
    getFarmDashboardAction(farmId, campaignId),
  ]);
  if (current.status === 'unavailable') return { status: 'backend-unavailable' };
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
    professionalRole: professionalRoleOf(current.user.professionalRole),
    avatarUrl: sessionUser.picture,
  };

  if (result.status !== 'ok') return { status: 'error', user };
  return { status: 'ok', user, dashboard: result.dashboard };
}

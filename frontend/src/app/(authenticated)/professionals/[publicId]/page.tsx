import { professionalRoleOf } from '@/core/models/identity.model';
import { notFound, redirect } from 'next/navigation';
import { getProfessionalProfileAction } from '@/core/actions/get-professional-profile.action';
import { fetchCurrentUser, getSessionUser } from '@/core/auth/server';
import { AppLayout } from '@/features/app-shell';
import BackendUnavailable from '@/features/auth/components/BackendUnavailable';
import { ProfessionalProfileScreen } from '@/features/professional-profile';
import { ROUTES } from '@/shared/constants/routes';

export const dynamic = 'force-dynamic';

interface ProfessionalPageProps {
  params: Promise<{ publicId: string }>;
}

/**
 * Perfil público de un profesional. Lo ve cualquier usuario logueado (productor o profesional); sin contacto, que
 * llega recién con un match aceptado. En escritorio se abre también como diálogo desde las cards ("Ver perfil").
 */
export default async function ProfessionalPage({ params }: ProfessionalPageProps) {
  const { publicId } = await params;

  const sessionUser = await getSessionUser();
  if (!sessionUser) redirect(ROUTES.login);

  // El estado del usuario y el perfil solo necesitan el token: van en paralelo.
  const [current, result] = await Promise.all([
    fetchCurrentUser(),
    getProfessionalProfileAction(Number(publicId)),
  ]);
  if (current.status === 'unavailable') return <BackendUnavailable />;
  if (current.status === 'not-registered') redirect(ROUTES.onboarding);

  const viewer = current.user.userType;
  if (viewer !== 'Producer' && viewer !== 'Professional') redirect(ROUTES.dashboard);

  if (result.status === 'unauthorized') redirect(ROUTES.login);
  if (result.status === 'not-found') notFound();
  if (result.status !== 'ok') return <BackendUnavailable />;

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
    >
      <ProfessionalProfileScreen profile={result.profile} />
    </AppLayout>
  );
}

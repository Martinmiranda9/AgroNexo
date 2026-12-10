import { notFound } from 'next/navigation';
import VerificationBanner from '@/ui/components/VerificationBanner';
import { REGISTRATION_FLOWS, resolveRegistrationKind } from '@/features/onboarding/config/flows';
import { AUTH_CONTINUE_PATH } from '@/core/auth/config';
import { fetchCurrentUser, getSessionUser } from '@/core/auth/server';
import WelcomeContent from './WelcomeContent';

// ─── Server Component: confirma rol/ID por URL limpia (/welcome/{publicId}/{kind}) ──────────────
// El nombre no va en la URL: sale de la sesión o, si está disponible, del registro ya persistido.

interface WelcomePageProps {
  params: Promise<{ publicId: string; kind: string }>;
}

export default async function WelcomePage({ params }: WelcomePageProps) {
  const { publicId, kind: kindParam } = await params;
  const kind = resolveRegistrationKind(kindParam);
  if (!kind || !/^\d+$/.test(publicId)) notFound();

  const user = await getSessionUser();
  const current = user ? await fetchCurrentUser() : null;
  const firstName =
    (current?.status === 'registered' ? current.user.firstName : undefined) ?? user?.firstName;

  return (
    <div className="bg-sage-50">
      {user && (
        <div className="mx-auto w-full max-w-md px-6 pt-6">
          <VerificationBanner provider={user.provider} />
        </div>
      )}
      <WelcomeContent
        firstName={firstName}
        publicId={publicId}
        roleLabel={REGISTRATION_FLOWS[kind].roleLabel}
        continueHref={AUTH_CONTINUE_PATH}
        continueLabel={kind === 'producer' ? 'Buscar profesionales' : 'Ir a mi panel'}
        nextStepText={
          kind === 'producer'
            ? 'Buscá al profesional que necesitás para tu campo.'
            : 'Mirá las solicitudes de los productores que te eligen.'
        }
      />
    </div>
  );
}

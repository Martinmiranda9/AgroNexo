import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getAccountantPortfolioAction } from '@/core/actions/accountant-portfolio.action';
import { fetchCurrentUser, getSessionUser } from '@/core/auth/server';
import { professionalRoleOf } from '@/core/models/identity.model';
import { isTaxMonth } from '@/core/models/tax-document.model';
import { AppLayout, HeaderActions } from '@/features/app-shell';
import BackendUnavailable from '@/features/auth/components/BackendUnavailable';
import { AccountantPortfolioScreen } from '@/features/portfolio';
import { ROUTES } from '@/shared/constants/routes';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Cartera' };

/**
 * Cartera del contador: los CUIT de los campos donde está en el equipo, los avisos y el cierre del mes. Solo para
 * contadores; el resto vuelve a su inicio. El mes va en `?month=AAAA-MM` (sin él, el anterior, que es el que se cierra).
 */
export default async function PortfolioPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const { month } = await searchParams;
  const sessionUser = await getSessionUser();
  if (!sessionUser) redirect(ROUTES.login);

  const [current, result] = await Promise.all([
    fetchCurrentUser(),
    getAccountantPortfolioAction(isTaxMonth(month) ? month : undefined),
  ]);
  if (current.status === 'unavailable') return <BackendUnavailable />;
  if (current.status === 'not-registered') redirect(ROUTES.onboarding);

  const professionalRole = professionalRoleOf(current.user.professionalRole);
  if (current.user.userType !== 'Professional' || professionalRole !== 'Accountant')
    redirect(current.user.userType === 'Producer' ? ROUTES.farms : ROUTES.dashboard);

  if (result.status === 'unauthorized') redirect(ROUTES.login);
  if (result.status === 'forbidden') redirect(ROUTES.dashboard);
  if (result.status !== 'ok') return <BackendUnavailable />;

  return (
    <AppLayout
      user={{
        firstName: current.user.firstName ?? sessionUser.firstName ?? '',
        lastName: sessionUser.lastName ?? '',
        role: 'Professional',
        publicId: current.user.publicId ?? null,
        professionalRole,
        avatarUrl: sessionUser.picture,
      }}
      desktopHeader={false}
    >
      <main>
        <AccountantPortfolioScreen portfolio={result.portfolio} toolbar={<HeaderActions />} />
      </main>
    </AppLayout>
  );
}

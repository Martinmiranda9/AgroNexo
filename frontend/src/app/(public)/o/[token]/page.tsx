import type { Metadata } from 'next';
import { getPublicWorkOrderAction } from '@/core/actions/public-work-order.action';
import BackendUnavailable from '@/features/auth/components/BackendUnavailable';
import { PublicWorkOrderScreen } from '@/features/farms';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Orden de trabajo',
  // El link es personal del contratista: que no lo indexen.
  robots: { index: false, follow: false },
};

interface PublicWorkOrderPageProps {
  params: Promise<{ token: string }>;
}

/** Orden para el contratista, sin cuenta: el token del link es la única credencial. */
export default async function PublicWorkOrderPage({ params }: PublicWorkOrderPageProps) {
  const { token } = await params;
  const result = await getPublicWorkOrderAction(token);
  if (result.status === 'unavailable') return <BackendUnavailable />;

  return (
    <PublicWorkOrderScreen token={token} order={result.status === 'ok' ? result.order : null} />
  );
}

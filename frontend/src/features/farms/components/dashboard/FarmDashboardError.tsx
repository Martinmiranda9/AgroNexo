'use client';

import Link from 'next/link';
import { MdOutlineCloudOff, MdRefresh } from 'react-icons/md';
import { ROUTES } from '@/shared/constants/routes';
import { Button } from '@/ui/components/Button';
import { Card } from '@/ui/components/Card';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/ui/components/Empty';

interface FarmDashboardErrorProps {
  /** Volver a intentar; sin él, recarga la página. */
  onRetry?: () => void;
}

/**
 * Error del tablero dentro del marco: la sesión está bien pero el tablero no llegó (el servidor no responde o algo
 * falló al armarlo). Ofrece volver a Campos o reintentar.
 */
export default function FarmDashboardError({ onRetry }: FarmDashboardErrorProps) {
  return (
    <main className="flex min-h-[70dvh] flex-col pt-5 pb-6 lg:pt-6">
      <Card role="alert" className="flex flex-1">
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <MdOutlineCloudOff aria-hidden />
            </EmptyMedia>
            <EmptyTitle className="text-heading-md tracking-heading">
              No pudimos cargar el tablero
            </EmptyTitle>
            <EmptyDescription>
              Tu sesión está bien, pero el servidor no responde en este momento. Probá de nuevo en
              unos segundos.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent className="flex-row justify-center">
            <Button asChild variant="outline">
              <Link href={ROUTES.farms}>Ir a Campos</Link>
            </Button>
            <Button type="button" onClick={onRetry ?? (() => window.location.reload())}>
              <MdRefresh data-icon="inline-start" size={18} aria-hidden />
              Reintentar
            </Button>
          </EmptyContent>
        </Empty>
      </Card>
    </main>
  );
}

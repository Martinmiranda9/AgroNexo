'use client';

import Link from 'next/link';
import { MdArrowBack, MdOutlineCloudOff, MdRefresh } from 'react-icons/md';
import { ROUTES, type FarmSection } from '@/shared/constants/routes';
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
import { farmSectionSubject } from '../../lib/farm-sections';
import FarmSectionTabs from './FarmSectionTabs';

interface FarmWorkspaceErrorProps {
  farmId: string;
  section: FarmSection;
  /** Volver a intentar; sin él, recarga la página. */
  onRetry?: () => void;
}

/**
 * Error de una solapa del campo: la sesión está bien pero los datos no llegaron. Nombra la solapa ("No pudimos cargar
 * los lotes del campo") y deja las solapas para probar otra, la vuelta a Campos y reintentar. El nombre del campo no
 * se muestra porque no llegó.
 */
export default function FarmWorkspaceError({ farmId, section, onRetry }: FarmWorkspaceErrorProps) {
  return (
    <main className="flex flex-col gap-5 pt-4 pb-6 lg:pt-6 lg:pb-8">
      <Button asChild variant="ghost" size="sm" className="-ml-2 self-start max-sm:min-h-11">
        <Link href={ROUTES.farms}>
          <MdArrowBack data-icon="inline-start" aria-hidden />
          Campos
        </Link>
      </Button>
      <FarmSectionTabs farmId={farmId} section={section} campaignParam={null} />
      <Card role="alert" className="flex min-h-[60dvh] flex-1">
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <MdOutlineCloudOff aria-hidden />
            </EmptyMedia>
            <EmptyTitle role="heading" aria-level={1} className="text-heading-md tracking-heading">
              No pudimos cargar {farmSectionSubject(section)}
            </EmptyTitle>
            <EmptyDescription>
              El servidor no respondió. Tu sesión sigue abierta: probá de nuevo en unos segundos o
              pasá a otra solapa.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent className="flex-row flex-wrap justify-center">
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

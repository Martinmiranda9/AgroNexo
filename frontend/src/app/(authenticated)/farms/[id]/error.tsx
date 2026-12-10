'use client';

import { useParams, usePathname } from 'next/navigation';
import { FarmWorkspaceError } from '@/features/farms';
import type { FarmSection } from '@/shared/constants/routes';

const SECTION_BY_SEGMENT: Record<string, FarmSection> = {
  'work-orders': 'workOrders',
  lots: 'lots',
  plan: 'plan',
  team: 'team',
  'tax-data': 'taxData',
  'tax-documents': 'taxDocuments',
};

// Si algo falla al armar una solapa del campo, el mismo error que cuando el servidor no responde, con reintentar.
export default function FarmWorkspaceErrorBoundary({ reset }: { error: Error; reset: () => void }) {
  const { id } = useParams<{ id: string }>();
  const segment = usePathname().split('/').at(-1) ?? '';

  return (
    <div className="px-4 sm:px-6">
      <FarmWorkspaceError
        farmId={id}
        section={SECTION_BY_SEGMENT[segment] ?? 'summary'}
        onRetry={reset}
      />
    </div>
  );
}

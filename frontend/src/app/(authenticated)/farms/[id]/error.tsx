'use client';

import { FarmDashboardError } from '@/features/farms';

// Si algo falla al armar el tablero, el mismo aviso que cuando el servidor no responde, con reintentar.
export default function FarmDashboardErrorBoundary({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="px-4 sm:px-6">
      <FarmDashboardError onRetry={reset} />
    </div>
  );
}

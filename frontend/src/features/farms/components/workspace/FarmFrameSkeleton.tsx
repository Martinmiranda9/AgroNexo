import type { ReactNode } from 'react';
import { Card } from '@/ui/components/Card';
import { Skeleton } from '@/ui/components/Skeleton';
import { FARM_SECTIONS } from '../../lib/farm-sections';

interface FarmFrameSkeletonProps {
  /** Qué se está cargando, para el lector de pantalla: "los lotes del campo". */
  label: string;
  /** La forma del contenido de la solapa; sin ella, una card con filas. */
  children?: ReactNode;
}

/**
 * Carga de cualquier solapa del campo: el mismo marco (nombre con la campaña al lado, bajada, acciones y las cinco
 * solapas) en Skeleton, para que nada salte al llegar los datos.
 */
export default function FarmFrameSkeleton({ label, children }: FarmFrameSkeletonProps) {
  return (
    <main
      role="status"
      aria-label={`Cargando ${label}`}
      className="flex flex-col gap-5 pt-4 pb-6 lg:pt-6 lg:pb-8"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-3">
            <Skeleton tone="canvas" className="h-9 w-60 max-w-full" />
            <Skeleton tone="canvas" className="h-10 w-44 rounded-full max-sm:w-full" />
          </div>
          <Skeleton tone="canvas" className="h-4 w-72 max-w-full" />
        </div>
        <div className="flex items-center gap-2 max-lg:hidden">
          <Skeleton tone="canvas" className="size-10 rounded-full" />
          <Skeleton tone="canvas" className="size-10 rounded-full" />
          <Skeleton tone="canvas" className="h-10 w-40 rounded-full" />
        </div>
      </div>
      <div aria-hidden className="border-border flex gap-4 overflow-hidden border-b px-3 pb-3">
        {FARM_SECTIONS.filter((tab) => !tab.taxOnly).map((tab) => (
          <Skeleton key={tab.section} tone="canvas" className="h-5 w-20 shrink-0" />
        ))}
      </div>
      {children ?? (
        <Card aria-hidden className="flex flex-col gap-3 p-4">
          <div className="flex flex-wrap justify-between gap-3">
            <Skeleton className="h-10 w-72 max-w-full rounded-full" />
            <Skeleton className="h-10 w-56 max-w-full rounded-full" />
          </div>
          <Skeleton className="h-10 w-full" />
          {[0, 1, 2, 3, 4, 5].map((row) => (
            <Skeleton key={row} className="h-12 w-full" />
          ))}
        </Card>
      )}
    </main>
  );
}

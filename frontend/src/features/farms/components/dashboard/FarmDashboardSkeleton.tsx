import { Card } from '@/ui/components/Card';
import { Skeleton } from '@/ui/components/Skeleton';

/**
 * Carga del tablero del campo: la misma disposición que `FarmDashboardScreen` (encabezado, card de la campaña, las
 * cuatro cifras, la card con pestañas y las de cultivos y labores) en Skeleton, para que nada salte al llegar los
 * datos.
 */
export default function FarmDashboardSkeleton() {
  return (
    <main
      role="status"
      aria-label="Cargando el tablero del campo"
      className="flex flex-col gap-4 pt-5 pb-6 lg:pt-4 lg:pb-0"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-2">
          <Skeleton tone="canvas" className="h-9 w-72 max-w-full" />
          <Skeleton tone="canvas" className="h-4 w-96 max-w-full" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton tone="canvas" className="h-10 w-48 rounded-full" />
          <Skeleton tone="canvas" className="hidden size-10 rounded-full lg:block" />
          <Skeleton tone="canvas" className="hidden size-10 rounded-full lg:block" />
          <Skeleton tone="canvas" className="h-10 flex-1 rounded-full lg:w-44 lg:flex-none" />
        </div>
      </div>

      <div aria-hidden className="grid gap-4 lg:grid-cols-[2fr_3fr]">
        <Skeleton tone="canvas" className="min-h-48 rounded-2xl" />
        <Card className="grid grid-cols-2 gap-2.5 p-2.5">
          {[0, 1, 2, 3].map((tile) => (
            <div key={tile} className="bg-surface-sunken flex flex-col gap-2 rounded-xl p-3.5">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-7 w-14" />
              <Skeleton className="h-4 w-full" />
            </div>
          ))}
        </Card>
      </div>

      <div aria-hidden className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <Card className="flex flex-col gap-3 p-4">
          <div className="flex gap-4">
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-5 w-16" />
            <Skeleton className="h-5 w-16" />
          </div>
          <div className="flex flex-wrap justify-between gap-3">
            <Skeleton className="h-10 w-72 rounded-full" />
            <Skeleton className="h-10 w-56 rounded-full" />
          </div>
          <Skeleton className="h-10 w-full" />
          {[0, 1, 2, 3, 4].map((row) => (
            <Skeleton key={row} className="h-12 w-full" />
          ))}
        </Card>
        <div className="flex flex-col gap-4">
          <Card className="flex flex-col gap-3 p-4">
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="h-2.5 w-full rounded-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
          </Card>
          <Card className="flex flex-col gap-3 p-4">
            <Skeleton className="h-5 w-1/2" />
            {[0, 1, 2, 3].map((row) => (
              <Skeleton key={row} className="h-2 w-full rounded-full" />
            ))}
          </Card>
        </div>
      </div>
    </main>
  );
}

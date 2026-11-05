import { Card } from '@/ui/components/Card';
import { Skeleton } from '@/ui/components/Skeleton';
import FarmFrameSkeleton from '../workspace/FarmFrameSkeleton';

/**
 * Carga del Resumen del campo: el marco compartido y, abajo, la disposición de `FarmDashboardScreen` (card de la
 * campaña, las cuatro cifras, la actividad reciente y las cards de cultivos y labores) en Skeleton.
 */
export default function FarmDashboardSkeleton() {
  return (
    <FarmFrameSkeleton label="el resumen del campo">
      <div aria-hidden className="grid gap-4 lg:grid-cols-[2fr_3fr]">
        <Skeleton tone="canvas" className="min-h-48 rounded-2xl" />
        <Card className="grid grid-cols-2 gap-2 p-2">
          {[0, 1, 2, 3].map((tile) => (
            <div key={tile} className="bg-surface-sunken flex flex-col gap-2 rounded-xl p-4">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-7 w-14" />
              <Skeleton className="h-4 w-full" />
            </div>
          ))}
        </Card>
      </div>

      <div aria-hidden className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <Card className="flex flex-col gap-3 p-4">
          <Skeleton className="h-5 w-36" />
          {[0, 1, 2, 3, 4].map((row) => (
            <Skeleton key={row} className="h-12 w-full" />
          ))}
        </Card>
        <div className="flex flex-col gap-4">
          <Card className="flex flex-col gap-3 p-4">
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="h-2 w-full rounded-full" />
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
    </FarmFrameSkeleton>
  );
}

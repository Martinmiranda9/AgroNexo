import { Card } from '@/ui/components/Card';
import { Skeleton } from '@/ui/components/Skeleton';
import FarmFrameSkeleton from '../workspace/FarmFrameSkeleton';

/**
 * Carga del Resumen del campo: el marco compartido y, abajo, la disposición de `FarmDashboardScreen` (la fila de
 * cuatro cifras, la card de la campaña con labores y cultivos al lado, y la actividad reciente) en Skeleton.
 */
export default function FarmDashboardSkeleton() {
  return (
    <FarmFrameSkeleton label="el resumen del campo">
      <div aria-hidden className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((tile) => (
          <Card key={tile} className="flex flex-col gap-2 p-4">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-7 w-14" />
            <Skeleton className="h-4 w-full" />
          </Card>
        ))}
      </div>

      <div
        aria-hidden
        className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)]"
      >
        <Skeleton tone="canvas" className="min-h-48 rounded-2xl" />
        <Card className="flex flex-col gap-3 p-4">
          <Skeleton className="h-5 w-1/2" />
          {[0, 1, 2].map((row) => (
            <Skeleton key={row} className="h-2 w-full rounded-full" />
          ))}
        </Card>
        <Card className="flex flex-col gap-3 p-4">
          <Skeleton className="h-5 w-1/2" />
          <Skeleton className="h-2 w-full rounded-full" />
          <Skeleton className="h-4 w-full" />
        </Card>
      </div>

      <Card aria-hidden className="flex flex-col gap-3 p-4">
        <Skeleton className="h-5 w-36" />
        {[0, 1, 2].map((row) => (
          <Skeleton key={row} className="h-12 w-full" />
        ))}
      </Card>
    </FarmFrameSkeleton>
  );
}

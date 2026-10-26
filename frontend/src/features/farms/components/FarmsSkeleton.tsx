import { Card } from '@/ui/components/Card';
import { SectionHeader } from '@/ui/components/SectionHeader';
import { Skeleton } from '@/ui/components/Skeleton';

/**
 * Carga de la lista de campos con la misma disposición que `FarmsScreen` (título, resumen y cards con su franja del
 * perímetro), para que nada salte al llegar los datos. Todavía no se sabe el rol: la bajada y el botón van en Skeleton.
 */
export default function FarmsSkeleton() {
  return (
    <main
      className="flex flex-col gap-4 pt-5 pb-6 lg:pt-4 lg:pb-0"
      role="status"
      aria-label="Cargando campos"
    >
      {/* La bajada va afuera del encabezado: dentro iría en un <p>, donde un Skeleton (div) no es válido. */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <SectionHeader as="h1" title="Campos" />
          <Skeleton tone="canvas" className="h-4 w-80 max-w-full" />
        </div>
        <Skeleton tone="canvas" className="h-10 w-36 rounded-full max-lg:w-full" />
      </div>
      <Card aria-hidden className="grid grid-cols-2 overflow-hidden lg:flex">
        {[0, 1, 2, 3].map((cell) => (
          <div
            key={cell}
            className="border-border flex flex-col gap-2 p-4 even:border-l sm:p-5 lg:flex-1 lg:border-l lg:first:border-l-0 [&:nth-child(n+3)]:border-t lg:[&:nth-child(n+3)]:border-t-0"
          >
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-7 w-18" />
          </div>
        ))}
      </Card>
      <ul aria-hidden className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((card) => (
          <li key={card} className="max-md:nth-[n+3]:hidden">
            <Card className="overflow-hidden">
              <Skeleton className="h-20 rounded-none" />
              <div className="flex flex-col gap-2.5 p-4">
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-3 w-2/5" />
                <Skeleton className="mt-1.5 h-3 w-11/12" />
                <Skeleton className="h-3 w-3/4" />
                <div className="border-border mt-3 flex items-center gap-2 border-t pt-3">
                  <Skeleton className="h-6 w-16 rounded-full" />
                  <Skeleton className="h-3 w-22" />
                </div>
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </main>
  );
}

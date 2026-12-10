import { AppLayoutSkeleton } from '@/features/app-shell';
import { Skeleton } from '@/ui/components/Skeleton';

// Mientras llega la cartera: el marco de la app con el título, los números y la tabla en Skeleton.
export default function PortfolioLoading() {
  return (
    <AppLayoutSkeleton label="la cartera" desktopHeader={false}>
      <div className="mx-auto flex max-w-[1180px] flex-col gap-6 px-4 pt-4 pb-10 sm:px-6">
        <Skeleton className="h-9 w-40" />
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
        <Skeleton className="h-80 w-full rounded-2xl" />
      </div>
    </AppLayoutSkeleton>
  );
}

import { AppLayoutSkeleton } from '@/features/app-shell';
import { FarmDashboardSkeleton } from '@/features/farms';

// Mientras llega el tablero: el marco de la app con la disposición del tablero en Skeleton.
export default function FarmDashboardLoading() {
  return (
    <AppLayoutSkeleton label="el tablero del campo" desktopHeader={false}>
      <FarmDashboardSkeleton />
    </AppLayoutSkeleton>
  );
}

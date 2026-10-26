import { AppLayoutSkeleton } from '@/features/app-shell';
import { FarmsSkeleton } from '@/features/farms';

// Mientras llegan los campos: el marco de la app con la disposición de `FarmsScreen` en Skeleton.
export default function FarmsLoading() {
  return (
    <AppLayoutSkeleton label="Campos" desktopHeader={false}>
      <FarmsSkeleton />
    </AppLayoutSkeleton>
  );
}

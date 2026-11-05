import { AppLayoutSkeleton } from '@/features/app-shell';
import { FarmFrameSkeleton } from '@/features/farms';

// Mientras llega la solapa: el marco de la app con el encabezado del campo y las solapas en Skeleton.
export default function FarmTeamLoading() {
  return (
    <AppLayoutSkeleton label="el equipo del campo" desktopHeader={false}>
      <FarmFrameSkeleton label="el equipo del campo" />
    </AppLayoutSkeleton>
  );
}

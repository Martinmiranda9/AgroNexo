import { AppLayoutSkeleton } from '@/features/app-shell';
import { FarmFrameSkeleton } from '@/features/farms';

// Mientras llega la solapa: el marco de la app con el encabezado del campo y las solapas en Skeleton.
export default function FarmTaxDocumentsLoading() {
  return (
    <AppLayoutSkeleton label="los documentos del campo" desktopHeader={false}>
      <FarmFrameSkeleton label="los documentos del campo" />
    </AppLayoutSkeleton>
  );
}

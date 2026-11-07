import type { ReactNode } from 'react';
import { AppLayout, type AppUser } from '@/features/app-shell';
import type { FarmSection } from '@/shared/constants/routes';
import FarmWorkspaceError from './FarmWorkspaceError';

interface FarmSectionLayoutProps {
  user: AppUser;
  farmId: string;
  section: FarmSection;
  /** La solapa; sin ella (los datos no llegaron), el error de la solapa con reintentar. */
  children?: ReactNode;
}

/**
 * Marco de la app para una solapa del campo, sin la barra de escritorio: avisos y ayuda van en el encabezado del campo.
 * La solapa va a todo el ancho: con muchas cards, centrarla dejaba los costados vacíos.
 */
export default function FarmSectionLayout({
  user,
  farmId,
  section,
  children,
}: FarmSectionLayoutProps) {
  return (
    <AppLayout user={user} desktopHeader={false}>
      {children ? (
        <main>{children}</main>
      ) : (
        <FarmWorkspaceError farmId={farmId} section={section} />
      )}
    </AppLayout>
  );
}

import type { ReactNode } from 'react';
import { TooltipProvider } from '@/ui/components/Tooltip';
import AppShell from '@/ui/layouts/AppShell';
import type { AppUser } from '../types';
import AppHeader from './AppHeader';
import DesktopSidebar from './DesktopSidebar';

interface AppLayoutProps {
  user: AppUser;
  /** Solicitudes esperando respuesta: contador junto a "Solicitudes" en el sidebar. */
  pendingCount?: number;
  /** Barra de arriba sin fondo propio (ver `AppHeader`). */
  transparentHeader?: boolean;
  /** En escritorio, la fila de avisos y ayuda. La apagan las pantallas que los ponen en su propio encabezado. */
  desktopHeader?: boolean;
  children: ReactNode;
}

/**
 * Marco de las pantallas autenticadas: el sidebar colapsable a la izquierda desde `lg` (con la cuenta al pie) y, arriba,
 * avisos y ayuda; en celular, la barra blanca con el menú. Sirve en pantallas de servidor y de cliente; el estado del sidebar lo da
 * `SidebarStateProvider` (layout de las rutas autenticadas).
 */
export default function AppLayout({
  user,
  pendingCount,
  transparentHeader,
  desktopHeader = true,
  children,
}: AppLayoutProps) {
  return (
    <TooltipProvider delay={300}>
      <AppShell
        header={
          <AppHeader
            user={user}
            pendingCount={pendingCount}
            transparent={transparentHeader}
            desktop={desktopHeader}
          />
        }
        sidebar={<DesktopSidebar user={user} pendingCount={pendingCount} />}
      >
        {children}
      </AppShell>
    </TooltipProvider>
  );
}

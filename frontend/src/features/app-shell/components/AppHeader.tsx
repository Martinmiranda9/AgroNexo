'use client';

import { memo, useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { MdOutlineMenu } from 'react-icons/md';
import { cn } from '@/shared/utils/cn';
import BrandLogo from '@/ui/components/BrandLogo';
import { Drawer, DrawerContent, DrawerTitle } from '@/ui/components/Drawer';
import { IconButton } from '@/ui/components/IconButton';
import type { AppUser } from '../types';
import AppSidebar from './AppSidebar';
import HeaderActions from './HeaderActions';

interface AppHeaderProps {
  user: AppUser;
  /** Solicitudes esperando respuesta: contador junto a "Solicitudes" en el menú del celular. */
  pendingCount?: number;
  /** Sin fondo propio, para que se vea el brillo de una pantalla de entrada que no scrollea (Buscar). */
  transparent?: boolean;
  /**
   * En escritorio, la fila con avisos y ayuda. Las pantallas que los ponen en su propio encabezado (el tablero del
   * campo) la apagan; en celular la barra siempre está.
   */
  desktop?: boolean;
}

/**
 * Barra de arriba. En celular y tablet es blanca, con el menú (abre el sidebar en un panel), el logo, avisos y ayuda.
 * En escritorio no hay barra: el perfil vive al pie del sidebar y avisos y ayuda quedan arriba a la derecha del
 * contenido, sin fondo.
 */
function AppHeader({
  user,
  pendingCount = 0,
  transparent = false,
  desktop = true,
}: AppHeaderProps) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  // Al elegir una sección en el panel del celular, el panel se cierra.
  useEffect(() => setMenuOpen(false), [pathname]);

  return (
    <header className={cn('z-30 max-lg:sticky max-lg:top-0', !desktop && 'lg:hidden')}>
      <div
        className={cn(
          'flex h-15 items-center gap-1 px-2 lg:hidden',
          transparent ? 'bg-transparent' : 'bg-card border-border border-b'
        )}
      >
        <IconButton
          variant="ghost"
          size="lg"
          shape="round"
          aria-label="Abrir menú"
          onClick={() => setMenuOpen(true)}
        >
          <MdOutlineMenu aria-hidden />
        </IconButton>
        <BrandLogo />
        <div className="ml-auto flex items-center gap-1">
          <HeaderActions variant="ghost" />
        </div>
      </div>

      {desktop && (
        <div className="hidden h-16 items-center justify-end gap-2 px-6 lg:flex">
          <HeaderActions />
        </div>
      )}

      <Drawer open={menuOpen} onOpenChange={setMenuOpen} swipeDirection="left">
        <DrawerContent className="p-0">
          <DrawerTitle className="sr-only">Menú</DrawerTitle>
          <AppSidebar user={user} pendingCount={pendingCount} />
        </DrawerContent>
      </Drawer>
    </header>
  );
}

// Memorizado: en pantallas cliente con estado propio (Buscar re-renderiza con cada tecla) el marco no se vuelve a
// renderizar si no cambian el usuario, el contador o el fondo.
export default memo(AppHeader);

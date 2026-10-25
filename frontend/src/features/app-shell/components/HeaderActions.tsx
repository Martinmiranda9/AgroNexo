'use client';

import { usePathname } from 'next/navigation';
import {
  MdOutlineHelpOutline,
  MdOutlineNotifications,
  MdOutlineNotificationsNone,
} from 'react-icons/md';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/ui/components/Empty';
import { PopoverHeader, PopoverTitle } from '@/ui/components/Popover';
import HeaderPopoverButton from './HeaderPopoverButton';
import ScreenGuideContent from './ScreenGuideContent';

/**
 * Avisos y ayuda de la pantalla: los dos íconos redondos que van arriba a la derecha. Avisos es solo visual (no hay
 * backend de notificaciones) y ayuda abre la guía de la pantalla. Las pantallas con encabezado propio (el tablero del
 * campo) los reciben por props desde la página y los ponen en su fila.
 */
export default function HeaderActions({ variant = 'surface' }: { variant?: 'surface' | 'ghost' }) {
  const pathname = usePathname();

  return (
    <>
      <HeaderPopoverButton
        label="Avisos"
        variant={variant}
        icon={<MdOutlineNotifications aria-hidden />}
      >
        <PopoverHeader>
          <PopoverTitle>Avisos</PopoverTitle>
        </PopoverHeader>
        <Empty className="p-4">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <MdOutlineNotificationsNone aria-hidden />
            </EmptyMedia>
            <EmptyTitle>Sin novedades</EmptyTitle>
            <EmptyDescription>
              Acá vas a ver los avisos de tus campos y solicitudes.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      </HeaderPopoverButton>
      <HeaderPopoverButton
        label="Ayuda"
        variant={variant}
        icon={<MdOutlineHelpOutline aria-hidden />}
      >
        <ScreenGuideContent pathname={pathname} />
      </HeaderPopoverButton>
    </>
  );
}

'use client';

import type { ReactNode } from 'react';
import { cn } from '@/shared/utils/cn';
import BrandLogo from '@/ui/components/BrandLogo';
import { Card } from '@/ui/components/Card';
import { Separator } from '@/ui/components/Separator';
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader } from '@/ui/components/Sidebar';
import { Skeleton } from '@/ui/components/Skeleton';
import AppShell from '@/ui/layouts/AppShell';
import { useSidebarState } from './SidebarStateProvider';

interface AppLayoutSkeletonProps {
  /** Nombre de la pantalla que está cargando, para el lector de pantalla. */
  label: string;
  /** Cards de la lista: la grilla imita la de la pantalla real para que nada salte al llegar los datos. */
  cards?: number;
  /** Clases de la grilla, las mismas que usa la lista de la pantalla. */
  gridClassName?: string;
  /** Contenido propio en vez del título y la grilla (el tablero del campo arma su disposición). */
  children?: ReactNode;
  /** Igual que en `AppLayout`: sin la fila de avisos y ayuda en escritorio. */
  desktopHeader?: boolean;
}

/**
 * Marcador de carga de las pantallas autenticadas (`loading.tsx`): el mismo marco que `AppLayout` (sidebar de una
 * columna con el ancho que eligió el usuario, la cuenta al pie y, arriba, avisos y ayuda) con Skeleton donde van el
 * título y las cards, o el contenido que pase la pantalla.
 */
export default function AppLayoutSkeleton({
  label,
  cards = 3,
  gridClassName = '',
  children,
  desktopHeader = true,
}: AppLayoutSkeletonProps) {
  const collapsed = useSidebarState()?.collapsed ?? false;

  const header = (
    <header className={cn(!desktopHeader && 'lg:hidden')}>
      <div className="bg-card border-border flex h-15 items-center gap-1 border-b px-2 lg:hidden">
        <Skeleton className="size-10 rounded-full" />
        <BrandLogo />
        <div className="ml-auto flex items-center gap-1">
          <Skeleton className="size-10 rounded-full" />
          <Skeleton className="size-10 rounded-full" />
        </div>
      </div>
      {desktopHeader && (
        <div className="hidden h-16 items-center justify-end gap-2 px-6 lg:flex">
          <Skeleton tone="canvas" className="size-10 rounded-full" />
          <Skeleton tone="canvas" className="size-10 rounded-full" />
        </div>
      )}
    </header>
  );

  const sidebar = (
    <Sidebar collapsed={collapsed} aria-hidden>
      <SidebarHeader>
        <div className="px-1">
          <BrandLogo />
        </div>
        <Skeleton className="h-10 w-full rounded-full" />
      </SidebarHeader>
      <SidebarContent>
        {[0, 1, 2].map((row) => (
          <Skeleton key={row} className="h-10 w-full rounded-full" />
        ))}
        <Separator />
        {[0, 1].map((row) => (
          <Skeleton key={row} className="h-10 w-full rounded-full" />
        ))}
      </SidebarContent>
      <SidebarFooter className="border-t-0">
        <Skeleton className="h-16 w-full rounded-2xl" />
      </SidebarFooter>
    </Sidebar>
  );

  return (
    <AppShell header={header} sidebar={sidebar}>
      {children ?? (
        <main
          className="mx-auto max-w-[1180px] pt-4 pb-10"
          role="status"
          aria-label={`Cargando ${label}`}
        >
          <Skeleton className="h-9 w-56" />
          <Skeleton className="mt-2 h-4 w-80 max-w-full" />
          <ul aria-hidden className={`mt-8 ${gridClassName}`}>
            {Array.from({ length: cards }, (_, index) => (
              <li key={index}>
                <Card className="flex flex-col gap-3 p-5">
                  <Skeleton className="h-4 w-1/3" />
                  <Skeleton className="h-5 w-2/3" />
                  <Skeleton className="h-4 w-full" />
                </Card>
              </li>
            ))}
          </ul>
        </main>
      )}
    </AppShell>
  );
}

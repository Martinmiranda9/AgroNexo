import * as React from 'react';
import { cn } from '@/shared/utils/cn';

/*
 * Barra de acción fija abajo, solo en celular y tablet (debajo de `lg`): la acción principal de la pantalla al
 * alcance del pulgar, a todo el ancho, con un `IconButton` "Más acciones" al lado si hace falta. Propio de AgroNexo
 * (Cashmere no trae una): fondo `card` con borde arriba y el margen de seguridad del celular. En escritorio la misma
 * acción vive en el encabezado. `ActionBarSpacer` va al final del contenido para que la barra no lo tape.
 */

function ActionBar({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-slot="action-bar"
      className={cn(
        'bg-card border-border fixed inset-x-0 bottom-0 z-30 flex items-center gap-2 border-t px-4 pt-3',
        'pb-[max(1rem,env(safe-area-inset-bottom))] lg:hidden',
        className
      )}
      {...props}
    />
  );
}

function ActionBarSpacer({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden
      data-slot="action-bar-spacer"
      className={cn('h-20 shrink-0 lg:hidden', className)}
      {...props}
    />
  );
}

export { ActionBar, ActionBarSpacer };

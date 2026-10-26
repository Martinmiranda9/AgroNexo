import type { ReactNode } from 'react';
import { SectionHeader } from '@/ui/components/SectionHeader';

const DESCRIPTION = {
  Producer: 'Tus campos y los profesionales que trabajan en cada uno.',
  Professional: 'Los campos donde sos parte del equipo.',
} as const;

interface FarmsHeaderProps {
  viewer: 'Producer' | 'Professional';
  /** Avisos y ayuda del marco: los pasa la página y van a la izquierda del botón principal (solo en escritorio). */
  toolbar?: ReactNode;
  /** El botón principal ("Nuevo campo"), si corresponde. */
  action?: ReactNode;
}

/**
 * Encabezado de Campos, igual que el del tablero: título y bajada a la izquierda; avisos, ayuda y el único botón
 * principal a la derecha (sin la barra de arriba en escritorio).
 */
export default function FarmsHeader({ viewer, toolbar, action }: FarmsHeaderProps) {
  return (
    <SectionHeader
      as="h1"
      title="Campos"
      description={DESCRIPTION[viewer]}
      actions={
        (toolbar || action) && (
          <>
            {toolbar && <div className="hidden items-center gap-2 lg:flex">{toolbar}</div>}
            {action}
          </>
        )
      }
    />
  );
}

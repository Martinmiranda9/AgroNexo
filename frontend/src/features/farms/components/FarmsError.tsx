'use client';

import type { ReactNode } from 'react';
import { MdOutlineCloudOff, MdRefresh } from 'react-icons/md';
import { Button } from '@/ui/components/Button';
import { Card } from '@/ui/components/Card';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/ui/components/Empty';
import FarmsHeader from './FarmsHeader';

interface FarmsErrorProps {
  viewer: 'Producer' | 'Professional';
  /** Avisos y ayuda del marco, como en la lista. */
  toolbar?: ReactNode;
}

/**
 * Error de la lista de campos dentro del marco: la sesión está bien pero la lista no llegó (el servidor no responde).
 * Mantiene el encabezado de la pantalla y ofrece reintentar.
 */
export default function FarmsError({ viewer, toolbar }: FarmsErrorProps) {
  return (
    <div className="flex flex-col gap-4 pt-5 pb-6 lg:pt-4 lg:pb-0">
      <FarmsHeader viewer={viewer} toolbar={toolbar} />
      <Card role="alert" className="flex min-h-90 lg:min-h-105">
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <MdOutlineCloudOff aria-hidden />
            </EmptyMedia>
            <EmptyTitle className="text-heading-md tracking-heading">
              No pudimos cargar tus campos
            </EmptyTitle>
            <EmptyDescription>
              Tu sesión está bien, pero el servidor no responde en este momento. Probá de nuevo en
              unos segundos.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button type="button" onClick={() => window.location.reload()}>
              <MdRefresh data-icon="inline-start" size={18} aria-hidden />
              Reintentar
            </Button>
          </EmptyContent>
        </Empty>
      </Card>
    </div>
  );
}

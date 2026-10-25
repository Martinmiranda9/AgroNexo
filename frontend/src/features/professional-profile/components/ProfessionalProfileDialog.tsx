'use client';

import { useCallback, useEffect, useId, useState } from 'react';
import { MdOutlineErrorOutline } from 'react-icons/md';
import { getProfessionalProfileAction } from '@/core/actions/get-professional-profile.action';
import type { GetProfessionalProfileResult } from '@/core/models/professional.model';
import { Alert, AlertDescription, AlertTitle } from '@/ui/components/Alert';
import { Button } from '@/ui/components/Button';
import { Dialog, DialogContent, DialogTitle } from '@/ui/components/Dialog';
import { Skeleton } from '@/ui/components/Skeleton';
import ProfessionalProfile from './ProfessionalProfile';

interface ProfessionalProfileDialogProps {
  publicId: number;
  /** Nombre que ya conoce quien abre el diálogo: título mientras carga o si falla. */
  name: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type LoadState = { status: 'loading' } | GetProfessionalProfileResult;

/** Perfil del profesional en un diálogo con el fondo difuminado (escritorio). Lo trae al abrirse. */
export default function ProfessionalProfileDialog({
  publicId,
  name,
  open,
  onOpenChange,
}: ProfessionalProfileDialogProps) {
  const titleId = useId();
  const [state, setState] = useState<LoadState>({ status: 'loading' });

  const load = useCallback(async () => {
    setState({ status: 'loading' });
    setState(await getProfessionalProfileAction(publicId));
  }, [publicId]);

  useEffect(() => {
    if (open) void load();
  }, [open, load]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="md" aria-labelledby={titleId}>
        {state.status === 'ok' ? (
          <ProfessionalProfile profile={state.profile} titleId={titleId} />
        ) : state.status === 'loading' ? (
          <div
            role="status"
            aria-label={`Cargando el perfil de ${name}`}
            className="flex flex-col gap-4"
          >
            <DialogTitle id={titleId} className="sr-only">
              Perfil de {name}
            </DialogTitle>
            <Skeleton className="h-28 w-full rounded-xl sm:h-32" />
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-72" />
            <Skeleton className="h-24 w-full rounded-2xl" />
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <DialogTitle id={titleId}>Perfil de {name}</DialogTitle>
            <Alert variant="destructive">
              <MdOutlineErrorOutline aria-hidden />
              <AlertTitle>
                {state.status === 'not-found'
                  ? 'Este perfil ya no está disponible'
                  : 'No pudimos cargar el perfil'}
              </AlertTitle>
              <AlertDescription>
                {state.status === 'not-found'
                  ? 'El profesional dio de baja su cuenta.'
                  : 'Revisá tu conexión y probá de nuevo.'}
              </AlertDescription>
            </Alert>
            {state.status !== 'not-found' && (
              <Button
                type="button"
                variant="outline"
                className="self-start"
                onClick={() => void load()}
              >
                Reintentar
              </Button>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

'use client';

import { useState } from 'react';
import Link from 'next/link';
import { MdOutlinePerson } from 'react-icons/md';
import { useMediaQuery } from '@/shared/hooks/useMediaQuery';
import { professionalRoute } from '@/shared/constants/routes';
import { Button } from '@/ui/components/Button';
import ProfessionalProfileDialog from './ProfessionalProfileDialog';

interface ViewProfileButtonProps {
  publicId: number;
  /** Nombre del profesional: completa el nombre accesible del botón y titula el diálogo mientras carga. */
  name: string;
  size?: 'sm' | 'default' | 'lg';
  className?: string;
}

/**
 * "Ver perfil": es un link al perfil (`/professionals/{publicId}`), así que en celular abre la página completa. En
 * escritorio intercepta el click y lo muestra en un diálogo sobre la pantalla actual, sin perder la lista.
 */
export default function ViewProfileButton({
  publicId,
  name,
  size = 'default',
  className,
}: ViewProfileButtonProps) {
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        variant="outline"
        size={size}
        className={className}
        nativeButton={false}
        render={<Link href={professionalRoute(publicId)} aria-label={`Ver perfil de ${name}`} />}
        onClick={(event) => {
          if (!isDesktop) return;
          event.preventDefault();
          setOpen(true);
        }}
      >
        <MdOutlinePerson data-icon="inline-start" aria-hidden />
        Ver perfil
      </Button>
      {isDesktop && (
        <ProfessionalProfileDialog
          publicId={publicId}
          name={name}
          open={open}
          onOpenChange={setOpen}
        />
      )}
    </>
  );
}

'use client';

import { useEffect, useState, type CSSProperties } from 'react';
import { useRouter } from 'next/navigation';
import { MdClose, MdOutlineEdit, MdOutlineErrorOutline } from 'react-icons/md';
import { getOwnProfessionalProfileAction } from '@/core/actions/get-own-professional-profile.action';
import type { GetOwnProfessionalProfileResult } from '@/core/models/professional.model';
import { useMediaQuery } from '@/shared/hooks/useMediaQuery';
import { cn } from '@/shared/utils/cn';
import { Alert, AlertDescription } from '@/ui/components/Alert';
import { Button } from '@/ui/components/Button';
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from '@/ui/components/Drawer';
import { Skeleton } from '@/ui/components/Skeleton';
import { toast } from '@/ui/components/Toaster';
import EditProfileForm from './EditProfileForm';

/** En escritorio entra desde la derecha como card flotante; en celular, como hoja desde abajo (igual que los de campos). */
const RIGHT_PANEL_STYLE = {
  '--drawer-inset': '0.75rem',
  '--drawer-content-width': 'min(34rem, calc(100vw - 1.5rem))',
} as CSSProperties;

type LoadState = { status: 'loading' } | GetOwnProfessionalProfileResult;

/** "Editar perfil" del dueño: abre el formulario en un drawer y, al guardar, refresca el perfil. */
export default function EditProfileButton() {
  const router = useRouter();
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<LoadState>({ status: 'loading' });

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setState({ status: 'loading' });
    getOwnProfessionalProfileAction().then((result) => {
      if (!cancelled) setState(result);
    });
    return () => {
      cancelled = true;
    };
  }, [open]);

  const onSaved = () => {
    setOpen(false);
    toast.success('Perfil actualizado');
    router.refresh();
  };

  return (
    <>
      <Button type="button" onClick={() => setOpen(true)}>
        <MdOutlineEdit data-icon="inline-start" aria-hidden />
        Editar perfil
      </Button>

      <Drawer
        open={open}
        onOpenChange={setOpen}
        swipeDirection={isDesktop ? 'right' : 'down'}
        showSwipeHandle={!isDesktop}
      >
        <DrawerContent
          style={isDesktop ? RIGHT_PANEL_STYLE : undefined}
          className={cn(isDesktop && 'rounded-2xl border')}
        >
          <DrawerHeader className="relative px-6 pt-6 pb-4 text-left group-data-[swipe-axis=y]/drawer-popup:text-left">
            <DrawerTitle>Editar perfil</DrawerTitle>
            <DrawerDescription>Lo que cargues acá se ve en tu perfil público.</DrawerDescription>
            <DrawerClose
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute top-3 right-3 rounded-full"
                  aria-label="Cerrar"
                />
              }
            >
              <MdClose size={16} aria-hidden />
            </DrawerClose>
          </DrawerHeader>

          {state.status === 'ok' ? (
            <EditProfileForm
              profile={state.profile}
              countryCode={state.countryCode}
              provinceCode={state.provinceCode}
              onSaved={onSaved}
            />
          ) : state.status === 'loading' ? (
            <div aria-hidden className="flex flex-col gap-4 px-6 pb-6">
              <Skeleton className="h-28 w-full" />
              <Skeleton className="h-28 w-full" />
              <Skeleton className="h-40 w-full" />
            </div>
          ) : (
            <div className="px-6 pb-6">
              <Alert variant="destructive" role="alert">
                <MdOutlineErrorOutline aria-hidden />
                <AlertDescription>
                  {state.status === 'unauthorized'
                    ? 'Tu sesión venció. Volvé a ingresar para editar tu perfil.'
                    : 'No pudimos cargar tu perfil. Probá de nuevo en unos minutos.'}
                </AlertDescription>
              </Alert>
            </div>
          )}
        </DrawerContent>
      </Drawer>
    </>
  );
}

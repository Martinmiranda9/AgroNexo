'use client';

import type { ReactNode } from 'react';
import { IconButton } from '@/ui/components/IconButton';
import { Popover, PopoverContent, PopoverTrigger } from '@/ui/components/Popover';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/ui/components/Tooltip';

interface HeaderPopoverButtonProps {
  label: string;
  icon: ReactNode;
  /** `surface` (blanco con borde) sobre el lienzo; `ghost` en la barra blanca del celular. */
  variant?: 'surface' | 'ghost';
  children: ReactNode;
}

/** Ícono redondo blanco de la barra de arriba (avisos, ayuda) que abre su contenido en un popover debajo. */
export default function HeaderPopoverButton({
  label,
  icon,
  variant = 'surface',
  children,
}: HeaderPopoverButtonProps) {
  return (
    <Popover>
      <Tooltip>
        <TooltipTrigger
          render={
            <PopoverTrigger
              render={<IconButton variant={variant} size="lg" shape="round" aria-label={label} />}
            />
          }
        >
          {icon}
        </TooltipTrigger>
        <TooltipContent>{label}</TooltipContent>
      </Tooltip>
      <PopoverContent align="end" sideOffset={10} className="w-80">
        {children}
      </PopoverContent>
    </Popover>
  );
}

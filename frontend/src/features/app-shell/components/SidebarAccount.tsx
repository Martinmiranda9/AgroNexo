'use client';

import Link from 'next/link';
import { MdMoreVert, MdOutlineLogout, MdOutlinePerson } from 'react-icons/md';
import { professionalRoute } from '@/shared/constants/routes';
import { cn } from '@/shared/utils/cn';
import { Avatar, AvatarFallback, AvatarImage } from '@/ui/components/Avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/ui/components/DropdownMenu';
import { ROLE_CAPTION, displayNameOf, initialsOf, signOut } from '../navigation';
import type { AppUser } from '../types';

/**
 * Tarjeta de la cuenta al pie del sidebar (la fila de usuario de Cashmere `sidebar-nav`, como la de la referencia
 * Careflow): foto o iniciales, nombre y rol, y el menú con el perfil público (solo el profesional tiene uno) y el
 * cierre de sesión. Toda la tarjeta abre el menú; con la columna colapsada queda solo la foto.
 */
export default function SidebarAccount({ user }: { user: AppUser }) {
  const name = displayNameOf(user);
  const role = ROLE_CAPTION[user.role];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`${name}, menú de la cuenta`}
        className={cn(
          'bg-background border-sidebar-border flex w-full items-center gap-2.5 rounded-2xl border p-2.5 text-left',
          'hover:bg-sidebar-accent data-popup-open:bg-sidebar-accent transition-colors duration-150',
          'focus-visible:ring-sidebar-ring/60 focus-visible:ring-2 focus-visible:outline-none',
          'group-data-[collapsed=true]/sidebar:justify-center group-data-[collapsed=true]/sidebar:border-transparent group-data-[collapsed=true]/sidebar:bg-transparent group-data-[collapsed=true]/sidebar:p-1'
        )}
      >
        <Avatar>
          <AvatarImage src={user.avatarUrl} alt="" referrerPolicy="no-referrer" />
          <AvatarFallback className="bg-pine text-sage-50 font-semibold">
            {initialsOf(user)}
          </AvatarFallback>
        </Avatar>
        <span className="flex min-w-0 flex-1 flex-col leading-tight group-data-[collapsed=true]/sidebar:sr-only">
          <span className="text-body-sm text-foreground truncate font-semibold">{name}</span>
          <span className="text-caption text-muted-foreground">{role}</span>
        </span>
        <MdMoreVert
          size={20}
          className="text-muted-foreground shrink-0 group-data-[collapsed=true]/sidebar:hidden"
          aria-hidden
        />
      </DropdownMenuTrigger>

      <DropdownMenuContent side="top" align="start" sideOffset={8} className="min-w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex flex-col gap-0.5 py-2">
            <span className="text-body-sm text-foreground font-semibold">{name}</span>
            <span className="text-caption text-muted-foreground tabular-nums">
              {role}
              {user.publicId !== null && ` · ID ${user.publicId}`}
            </span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        {user.role === 'Professional' && user.publicId !== null && (
          <DropdownMenuItem render={<Link href={professionalRoute(user.publicId)} />}>
            <MdOutlinePerson size={16} aria-hidden />
            Mi perfil
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onClick={signOut}>
          <MdOutlineLogout size={16} aria-hidden />
          Cerrar sesión
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

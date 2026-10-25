import type { ReactNode } from 'react';
import { MdAdd, MdOutlineCalendarToday } from 'react-icons/md';
import type { Workspace } from '@/core/models/farm.model';
import { Badge } from '@/ui/components/Badge';
import { Button } from '@/ui/components/Button';
import { formatMonthYear } from '../../lib/dashboard-view';

interface DashboardHeaderProps {
  /** "Buenos días", "Buenas tardes" o "Buenas noches", según la hora de Argentina. */
  greeting: string;
  firstName: string;
  workspace: Workspace;
  archived: boolean;
  /** "23 de octubre 2026". */
  todayLabel: string;
  /** Avisos y ayuda del marco: los pasa la página y van a la izquierda del botón principal (solo en escritorio). */
  toolbar?: ReactNode;
  /** Sin él (campo archivado) no hay botón principal. */
  onNewActivity?: () => void;
}

/**
 * Encabezado del tablero, como el de la referencia Careflow: el saludo y, debajo en una línea, los datos del campo
 * (nombre, ID, ubicación y desde cuándo está en AgroNexo). A la derecha la fecha de hoy, avisos, ayuda y el único
 * botón principal de la pantalla.
 */
export default function DashboardHeader({
  greeting,
  firstName,
  workspace,
  archived,
  todayLabel,
  toolbar,
  onNewActivity,
}: DashboardHeaderProps) {
  const place = [workspace.locality, workspace.province].filter(Boolean).join(', ');

  return (
    <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0">
        <h1 className="text-heading-lg tracking-heading text-foreground font-semibold">
          {firstName ? `${greeting}, ${firstName}` : greeting}
        </h1>
        <p className="text-body-sm text-muted-foreground mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-foreground font-semibold">{workspace.name}</span>
          <span aria-hidden>·</span>
          <span className="tabular-nums">ID {workspace.publicId}</span>
          {place && (
            <>
              <span aria-hidden>·</span>
              <span>{place}</span>
            </>
          )}
          <span aria-hidden className="max-lg:hidden">
            ·
          </span>
          <span className="max-lg:hidden">
            En AgroNexo desde {formatMonthYear(workspace.createdAt)}
          </span>
          {archived && <Badge variant="secondary">Archivado</Badge>}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="surface" size="lg" className="tabular-nums">
          <MdOutlineCalendarToday aria-hidden />
          {todayLabel}
        </Badge>
        {toolbar && <div className="hidden items-center gap-2 lg:flex">{toolbar}</div>}
        {onNewActivity && (
          <Button type="button" className="max-lg:w-full" onClick={onNewActivity}>
            <MdAdd data-icon="inline-start" size={18} aria-hidden />
            Nueva actividad
          </Button>
        )}
      </div>
    </header>
  );
}

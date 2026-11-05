'use client';

import { MdOutlineInfo } from 'react-icons/md';
import type { Workspace } from '@/core/models/farm.model';
import { Button } from '@/ui/components/Button';
import {
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '@/ui/components/Popover';
import { formatMonthYear } from '../../lib/dashboard-view';

/**
 * "Datos del campo": lo que sirve de referencia pero no para decidir (ID, dueño, superficie declarada, antigüedad),
 * replegado en un popover para que el encabezado del campo quede liviano.
 */
export default function FarmDetailsPopover({ workspace }: { workspace: Workspace }) {
  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            variant="ghost"
            size="sm"
            className="-ml-2 max-sm:min-h-11 max-sm:min-w-11 max-sm:px-0"
            aria-label="Datos del campo"
          />
        }
      >
        <MdOutlineInfo data-icon="inline-start" aria-hidden />
        <span className="max-sm:sr-only">Datos del campo</span>
      </PopoverTrigger>
      <PopoverContent align="start">
        <PopoverHeader>
          <PopoverTitle>Datos del campo</PopoverTitle>
        </PopoverHeader>
        <dl className="grid grid-cols-[max-content_minmax(0,1fr)] gap-x-4 gap-y-1.5">
          <dt className="text-muted-foreground">ID</dt>
          <dd className="text-foreground tabular-nums">{workspace.publicId}</dd>
          <dt className="text-muted-foreground">Dueño</dt>
          <dd className="text-foreground">{workspace.producerName}</dd>
          <dt className="text-muted-foreground">Superficie</dt>
          <dd className="text-foreground tabular-nums">
            {workspace.totalHectares.toLocaleString('es-AR')} ha
          </dd>
          <dt className="text-muted-foreground">En AgroNexo desde</dt>
          <dd className="text-foreground">{formatMonthYear(workspace.createdAt)}</dd>
        </dl>
      </PopoverContent>
    </Popover>
  );
}

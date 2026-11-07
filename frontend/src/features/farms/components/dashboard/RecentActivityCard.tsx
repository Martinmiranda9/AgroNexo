import Link from 'next/link';
import type { ReactNode } from 'react';
import { MdArrowForward, MdOutlineEventNote } from 'react-icons/md';
import type { FarmActivity } from '@/core/models/farm-dashboard.model';
import { Badge, BadgeDot } from '@/ui/components/Badge';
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/ui/components/Table';
import {
  ACTIVITY_STATUS_LABEL,
  ACTIVITY_TYPE_LABEL,
  authorRoleLabel,
  formatDay,
  numberLabel,
} from '../../lib/dashboard-view';
import { STATUS_BADGE, TYPE_ICON } from './ActivityTable';

/** Las que entran en el Resumen sin scroll; el resto está en la solapa Actividades. */
const SHOWN = 5;

interface RecentActivityCardProps {
  activities: FarmActivity[];
  /** Solapa Actividades, con la campaña elegida. */
  allHref: string;
  emptyAction?: ReactNode;
}

/**
 * Actividad reciente del Resumen: las últimas actividades, solo para mirar (sin filtros ni cambios de estado), y un
 * link a la solapa Actividades, donde están todas con sus acciones.
 */
export default function RecentActivityCard({
  activities,
  allHref,
  emptyAction,
}: RecentActivityCardProps) {
  const shown = activities.slice(0, SHOWN);

  return (
    <Card className="flex min-w-0 flex-col gap-3 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-body text-foreground font-semibold">Actividad reciente</h2>
          {shown.length > 0 && (
            <p className="text-caption text-muted-foreground mt-0.5">
              {shown.length === 1 ? 'La más reciente' : `Las ${shown.length} más recientes`}
            </p>
          )}
        </div>
        {shown.length > 0 && (
          <Button
            render={<Link href={allHref} />}
            nativeButton={false}
            variant="secondary"
            size="sm"
          >
            Ver todas
            <MdArrowForward data-icon="inline-end" aria-hidden />
          </Button>
        )}
      </div>

      {shown.length === 0 ? (
        <Empty className="border-border rounded-xl border border-dashed">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <MdOutlineEventNote aria-hidden />
            </EmptyMedia>
            <EmptyTitle>Todavía no hay actividades</EmptyTitle>
            <EmptyDescription>
              Registrá siembras, pulverizaciones o visitas para que el equipo vea en qué anda el
              campo.
            </EmptyDescription>
          </EmptyHeader>
          {emptyAction && <EmptyContent>{emptyAction}</EmptyContent>}
        </Empty>
      ) : (
        <>
          <ul
            aria-label="Actividad reciente"
            className="divide-border flex flex-col divide-y md:hidden"
          >
            {shown.map((activity) => {
              const TypeIcon = TYPE_ICON[activity.type];
              return (
                <li key={activity.id} className="flex items-center gap-3 py-3">
                  <span className="bg-surface-sunken text-foreground flex size-9 shrink-0 items-center justify-center rounded-full">
                    <TypeIcon size={17} aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-body text-foreground font-semibold">{activity.title}</p>
                    <p className="text-body-sm text-muted-foreground tabular-nums">
                      {activity.lot?.name ?? 'Todo el campo'} · {formatDay(activity.date)} ·{' '}
                      {activity.author.name}
                    </p>
                  </div>
                  <Badge variant={STATUS_BADGE[activity.status]}>
                    <BadgeDot />
                    {ACTIVITY_STATUS_LABEL[activity.status]}
                  </Badge>
                </li>
              );
            })}
          </ul>

          <div className="border-border overflow-x-auto rounded-xl border max-md:hidden">
            <Table density="compact">
              <TableHeader className="bg-surface-sunken">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-4">Actividad</TableHead>
                  <TableHead>Fecha</TableHead>
                  <TableHead>Lote</TableHead>
                  <TableHead>Responsable</TableHead>
                  <TableHead className="pr-3">Estado</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {shown.map((activity) => {
                  const TypeIcon = TYPE_ICON[activity.type];
                  return (
                    <TableRow key={activity.id}>
                      <TableCell className="pl-4">
                        <div className="flex items-center gap-2.5">
                          <span className="bg-surface-sunken text-foreground flex size-7 shrink-0 items-center justify-center rounded-full">
                            <TypeIcon size={15} aria-hidden />
                          </span>
                          <span className="min-w-0">
                            <span className="text-foreground block font-medium">
                              {activity.title}
                            </span>
                            <span className="text-caption text-muted-foreground block">
                              {ACTIVITY_TYPE_LABEL[activity.type]}
                              {activity.hectaresWorked !== null &&
                                ` · ${numberLabel(activity.hectaresWorked)} ha`}
                            </span>
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground tabular-nums">
                        {formatDay(activity.date)}
                      </TableCell>
                      <TableCell className="text-foreground">
                        {activity.lot?.name ?? 'Todo el campo'}
                      </TableCell>
                      <TableCell>
                        <span className="text-foreground block">{activity.author.name}</span>
                        <span className="text-caption text-muted-foreground block">
                          {authorRoleLabel(activity.author.role)}
                        </span>
                      </TableCell>
                      <TableCell className="pr-3">
                        <Badge variant={STATUS_BADGE[activity.status]}>
                          <BadgeDot />
                          {ACTIVITY_STATUS_LABEL[activity.status]}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </>
      )}
    </Card>
  );
}

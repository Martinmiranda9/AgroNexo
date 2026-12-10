'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { MdMoreHoriz, MdOutlineAssignment, MdOutlineLock } from 'react-icons/md';
import type {
  FarmActivity,
  FarmActivityStatus,
  FarmActivityType,
  Lot,
} from '@/core/models/farm-dashboard.model';
import type { Workspace } from '@/core/models/farm.model';
import { Badge, BadgeDot } from '@/ui/components/Badge';
import { Button } from '@/ui/components/Button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/ui/components/DropdownMenu';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/ui/components/Empty';
import { IconButton } from '@/ui/components/IconButton';
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from '@/ui/components/Item';
import { NativeSelect, NativeSelectOption } from '@/ui/components/NativeSelect';
import {
  Pagination,
  PaginationButton,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
  pageWindow,
} from '@/ui/components/Pagination';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/ui/components/Table';
import { ToggleGroup, ToggleGroupItem } from '@/ui/components/ToggleGroup';
import { ACTIVITY_STATUS_LABEL, ACTIVITY_TYPE_LABEL, formatDay } from '../../lib/dashboard-view';
import {
  agendaDate,
  assigneeLines,
  inputsSummary,
  memberName,
  sortForList,
} from '../../lib/work-order-view';
import { STATUS_BADGE, TYPE_ICON } from '../dashboard/ActivityTable';

const ALL = 'all';
const MINE = 'mine';
const PAGE_SIZE = 10;

type StatusFilter = 'all' | 'Planned' | 'Open' | 'Completed' | 'Tasks';

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'Todas' },
  { value: 'Planned', label: 'Pendiente' },
  { value: 'Open', label: 'En proceso' },
  { value: 'Completed', label: 'Finalizado' },
  { value: 'Tasks', label: 'Tareas' },
];

const matchesStatus = (activity: FarmActivity, filter: StatusFilter): boolean => {
  switch (filter) {
    case 'Planned':
      return activity.status === 'Planned';
    case 'Open':
      return activity.status === 'Started' || activity.status === 'InProgress';
    case 'Completed':
      return activity.status === 'Completed';
    case 'Tasks':
      return activity.type === 'Task';
    default:
      return true;
  }
};

/** Los estados a los que se pasa a mano; una orden se finaliza cargando lo ejecutado. */
const MANUAL_STATUSES: FarmActivityStatus[] = ['Planned', 'Started', 'InProgress', 'Completed'];

export interface WorkOrderRowActions {
  onOpen: (activity: FarmActivity) => void;
  onChangeStatus: (activity: FarmActivity, status: FarmActivityStatus) => void;
  onExecute: (activity: FarmActivity) => void;
  onDuplicate?: (activity: FarmActivity) => void;
  onEdit: (activity: FarmActivity) => void;
  onDelete: (activity: FarmActivity) => void;
}

interface WorkOrdersTableProps extends WorkOrderRowActions {
  activities: FarmActivity[];
  lots: Lot[];
  workspace: Workspace;
  pendingId: string | null;
  emptyAction?: ReactNode;
}

/**
 * Órdenes y tareas de la campaña: filtro por estado en pastillas, por tipo, lote y responsable ("Asignadas a mí" para
 * los profesionales), y la tabla con fecha, orden, lote, responsable, insumos y estado. Lo abierto va primero, de lo
 * más cercano a lo más lejano. En celular, la misma lista en cards.
 */
export default function WorkOrdersTable({
  activities,
  lots,
  workspace,
  pendingId,
  emptyAction,
  ...actions
}: WorkOrdersTableProps) {
  const [status, setStatus] = useState<StatusFilter>('all');
  const [type, setType] = useState<string>(ALL);
  const [lotId, setLotId] = useState<string>(ALL);
  const [assignee, setAssignee] = useState<string>(ALL);
  const [page, setPage] = useState(1);

  const externalNames = useMemo(
    () =>
      [
        ...new Set(activities.filter((a) => a.assignee?.isExternal).map((a) => a.assignee!.name)),
      ].sort(),
    [activities]
  );
  const types = useMemo(
    () => [...new Set(activities.map((a) => a.type))] as FarmActivityType[],
    [activities]
  );

  const rows = useMemo(
    () =>
      sortForList(activities)
        .filter((a) => matchesStatus(a, status))
        .filter((a) => type === ALL || a.type === type)
        .filter((a) => lotId === ALL || a.lot?.id === lotId)
        .filter((a) => {
          if (assignee === ALL) return true;
          if (assignee === MINE) return a.assignee?.memberId === workspace.myMemberId;
          return (
            a.assignee?.memberId === assignee ||
            (a.assignee?.isExternal && a.assignee.name === assignee)
          );
        }),
    [activities, status, type, lotId, assignee, workspace.myMemberId]
  );

  useEffect(() => setPage(1), [status, type, lotId, assignee]);

  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageRows = rows.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const firstRow = rows.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const lastRow = Math.min(currentPage * PAGE_SIZE, rows.length);

  const rowMenu = (activity: FarmActivity) => (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <IconButton
            variant="ghost"
            size="sm"
            shape="round"
            disabled={pendingId === activity.id}
            aria-label={`Más acciones de ${activity.title}`}
          />
        }
      >
        <MdMoreHoriz aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-52">
        <DropdownMenuItem onClick={() => actions.onOpen(activity)}>Ver detalle</DropdownMenuItem>
        {activity.canChangeStatus &&
          MANUAL_STATUSES.filter(
            (next) => next !== activity.status && !(next === 'Completed' && activity.isWorkOrder)
          ).map((next) => (
            <DropdownMenuItem key={next} onClick={() => actions.onChangeStatus(activity, next)}>
              Pasar a {ACTIVITY_STATUS_LABEL[next].toLowerCase()}
            </DropdownMenuItem>
          ))}
        {activity.canChangeStatus && activity.isWorkOrder && activity.status !== 'Completed' && (
          <DropdownMenuItem onClick={() => actions.onExecute(activity)}>
            Cargar lo ejecutado
          </DropdownMenuItem>
        )}
        {activity.isWorkOrder && actions.onDuplicate && (
          <DropdownMenuItem onClick={() => actions.onDuplicate!(activity)}>
            Duplicar para otro lote
          </DropdownMenuItem>
        )}
        {activity.canEdit && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => actions.onEdit(activity)}>Editar</DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onClick={() => actions.onDelete(activity)}>
              Borrar
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );

  const statusBadge = (activity: FarmActivity) => (
    <Badge variant={STATUS_BADGE[activity.status]}>
      <BadgeDot />
      {ACTIVITY_STATUS_LABEL[activity.status]}
    </Badge>
  );

  const titleButton = (activity: FarmActivity) => (
    <Button
      type="button"
      variant="link"
      className="text-foreground h-auto p-0 text-left font-semibold whitespace-normal"
      onClick={() => actions.onOpen(activity)}
    >
      {activity.title}
    </Button>
  );

  if (activities.length === 0) {
    return (
      <Empty className="border-border rounded-lg border border-dashed">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <MdOutlineAssignment aria-hidden />
          </EmptyMedia>
          <EmptyTitle>Todavía no hay órdenes en esta campaña</EmptyTitle>
          <EmptyDescription>
            Armá la primera orden con el lote, el responsable y los insumos, o creala desde el plan
            de la campaña.
          </EmptyDescription>
        </EmptyHeader>
        {emptyAction && <EmptyContent>{emptyAction}</EmptyContent>}
      </Empty>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <ToggleGroup
          aria-label="Filtrar por estado"
          value={[status]}
          onValueChange={(next) => setStatus((next[0] as StatusFilter | undefined) ?? 'all')}
        >
          {STATUS_FILTERS.map((option) => (
            <ToggleGroupItem key={option.value} value={option.value} size="sm">
              {option.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <NativeSelect
          size="sm"
          value={type}
          onChange={(event) => setType(event.target.value)}
          aria-label="Filtrar por tipo"
        >
          <NativeSelectOption value={ALL}>Todos los tipos</NativeSelectOption>
          {types.map((option) => (
            <NativeSelectOption key={option} value={option}>
              {ACTIVITY_TYPE_LABEL[option]}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        {lots.length > 0 && (
          <NativeSelect
            size="sm"
            value={lotId}
            onChange={(event) => setLotId(event.target.value)}
            aria-label="Filtrar por lote"
          >
            <NativeSelectOption value={ALL}>Todos los lotes</NativeSelectOption>
            {lots.map((lot) => (
              <NativeSelectOption key={lot.id} value={lot.id}>
                {lot.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        )}
        <NativeSelect
          size="sm"
          value={assignee}
          onChange={(event) => setAssignee(event.target.value)}
          aria-label="Filtrar por responsable"
        >
          <NativeSelectOption value={ALL}>Todos los responsables</NativeSelectOption>
          {workspace.myMemberId && (
            <NativeSelectOption value={MINE}>Asignadas a mí</NativeSelectOption>
          )}
          {workspace.members.map((member) => (
            <NativeSelectOption key={member.id} value={member.id}>
              {memberName(member)}
            </NativeSelectOption>
          ))}
          {externalNames.map((name) => (
            <NativeSelectOption key={name} value={name}>
              {name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>

      <ul aria-label="Órdenes y tareas" className="flex flex-col gap-2 md:hidden">
        {pageRows.length > 0 ? (
          pageRows.map((activity) => (
            <Item key={activity.id} variant="outline" render={<li />}>
              <ItemContent>
                <ItemDescription className="tabular-nums">
                  {formatDay(agendaDate(activity))} · {ACTIVITY_TYPE_LABEL[activity.type]}
                </ItemDescription>
                <ItemTitle>{titleButton(activity)}</ItemTitle>
                <ItemDescription>
                  {[
                    activity.lot?.name,
                    activity.assignee?.name,
                    activity.inputs.length > 0 && `${inputsSummary(activity)} insumos`,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </ItemDescription>
              </ItemContent>
              <ItemActions>
                {statusBadge(activity)}
                {rowMenu(activity)}
              </ItemActions>
            </Item>
          ))
        ) : (
          <li className="text-body-sm text-muted-foreground py-6 text-center">
            No hay órdenes con esos filtros.
          </li>
        )}
      </ul>

      <div className="border-border overflow-x-auto rounded-lg border max-md:hidden">
        <Table density="compact">
          <TableHeader className="bg-surface-sunken">
            <TableRow className="hover:bg-transparent">
              <TableHead className="pl-4">Para el</TableHead>
              <TableHead>Orden o tarea</TableHead>
              <TableHead>Lote</TableHead>
              <TableHead>Responsable</TableHead>
              <TableHead>Insumos</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="w-10 pr-3">
                <span className="sr-only">Acciones</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pageRows.length > 0 ? (
              pageRows.map((activity) => {
                const TypeIcon = TYPE_ICON[activity.type];
                const who = assigneeLines(activity);
                return (
                  <TableRow key={activity.id}>
                    <TableCell className="text-muted-foreground pl-4 tabular-nums">
                      {formatDay(agendaDate(activity))}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <span className="bg-surface-sunken text-foreground flex size-7 shrink-0 items-center justify-center rounded-full">
                          <TypeIcon size={15} aria-hidden />
                        </span>
                        <span className="min-w-0">
                          {titleButton(activity)}
                          <span className="text-caption text-muted-foreground flex items-center gap-1.5">
                            {ACTIVITY_TYPE_LABEL[activity.type]}
                            {activity.visibility === 'Private' && (
                              <Badge variant="outline">
                                <MdOutlineLock aria-hidden />
                                Privada
                              </Badge>
                            )}
                          </span>
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-foreground">{activity.lot?.name ?? '—'}</TableCell>
                    <TableCell>
                      {who ? (
                        <>
                          <span className="text-foreground block">{who.name}</span>
                          <span className="text-caption text-muted-foreground block">
                            {who.detail}
                          </span>
                        </>
                      ) : (
                        <span className="text-muted-foreground">Sin asignar</span>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground tabular-nums">
                      {inputsSummary(activity)}
                    </TableCell>
                    <TableCell>{statusBadge(activity)}</TableCell>
                    <TableCell className="pr-3 text-right">{rowMenu(activity)}</TableCell>
                  </TableRow>
                );
              })
            ) : (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={7} className="text-muted-foreground h-20 text-center">
                  No hay órdenes con esos filtros.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-muted-foreground text-sm tabular-nums" aria-live="polite">
          {firstRow}–{lastRow} de {rows.length}
        </span>
        {pageCount > 1 && (
          <Pagination>
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  disabled={currentPage === 1}
                  onClick={() => setPage(currentPage - 1)}
                />
              </PaginationItem>
              {pageWindow(currentPage, pageCount).map((item, index) => (
                <PaginationItem key={item ?? `gap-${index}`}>
                  {item === null ? (
                    <PaginationEllipsis />
                  ) : (
                    <PaginationButton
                      isActive={item === currentPage}
                      aria-label={`Página ${item}`}
                      onClick={() => setPage(item)}
                    >
                      {item}
                    </PaginationButton>
                  )}
                </PaginationItem>
              ))}
              <PaginationItem>
                <PaginationNext
                  disabled={currentPage === pageCount}
                  onClick={() => setPage(currentPage + 1)}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        )}
      </div>
    </div>
  );
}

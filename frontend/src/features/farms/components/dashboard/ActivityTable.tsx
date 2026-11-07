'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import type { IconType } from 'react-icons';
import {
  MdArrowDownward,
  MdArrowUpward,
  MdMoreHoriz,
  MdOutlineAgriculture,
  MdOutlineAssignment,
  MdOutlineDirectionsCar,
  MdOutlineEventNote,
  MdOutlineGrass,
  MdOutlineLandscape,
  MdOutlineMoreHoriz,
  MdOutlineScience,
  MdOutlineVisibility,
  MdOutlineWaterDrop,
} from 'react-icons/md';
import type {
  FarmActivity,
  FarmActivityStatus,
  FarmActivityType,
} from '@/core/models/farm-dashboard.model';
import { Badge, BadgeDot } from '@/ui/components/Badge';
import { Button } from '@/ui/components/Button';
import { Checkbox } from '@/ui/components/Checkbox';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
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
import { SearchInput } from '@/ui/components/SearchInput';
import { SelectionBar } from '@/ui/components/SelectionBar';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/ui/components/Table';
import { ToggleGroup, ToggleGroupItem } from '@/ui/components/ToggleGroup';
import {
  ACTIVITY_STATUS_LABEL,
  ACTIVITY_STATUS_OPTIONS,
  ACTIVITY_TYPE_LABEL,
  authorRoleLabel,
  formatDay,
  numberLabel,
} from '../../lib/dashboard-view';

const ALL = 'all';

const PAGE_SIZES = [5, 10, 20] as const;

/** Ícono de cada tipo de actividad (también lo usa la actividad reciente del Resumen). */
export const TYPE_ICON: Record<FarmActivityType, IconType> = {
  Sowing: MdOutlineGrass,
  Spraying: MdOutlineWaterDrop,
  Fertilization: MdOutlineScience,
  Harvest: MdOutlineAgriculture,
  Tillage: MdOutlineLandscape,
  Monitoring: MdOutlineVisibility,
  Visit: MdOutlineDirectionsCar,
  Task: MdOutlineAssignment,
  Other: MdOutlineMoreHoriz,
};

/** Estado en pill clara: naranja lo pendiente, gris al inicio y en proceso, verde al terminar. */
export const STATUS_BADGE: Record<FarmActivityStatus, 'secondary' | 'warning' | 'success'> = {
  Planned: 'warning',
  Started: 'secondary',
  InProgress: 'secondary',
  Completed: 'success',
};

/** El paso siguiente de cada estado, para el botón de la fila (como el "Follow up" de la referencia Careflow). */
const NEXT_STEP: Partial<
  Record<FarmActivityStatus, { status: FarmActivityStatus; label: string }>
> = {
  Planned: { status: 'Started', label: 'Empezar' },
  Started: { status: 'InProgress', label: 'Empezar' },
  InProgress: { status: 'Completed', label: 'Finalizar' },
};

interface ActivityTableProps {
  activities: FarmActivity[];
  /** Actividad que se está guardando (deshabilita su cambio de estado). */
  pendingId: string | null;
  onChangeStatus: (activity: FarmActivity, status: FarmActivityStatus) => void;
  /** Cambio de estado de varias actividades a la vez, desde la barra de la selección. */
  onChangeStatusMany: (activities: FarmActivity[], status: FarmActivityStatus) => Promise<void>;
  emptyAction?: ReactNode;
  /** Lotes del campo: con ellos aparece el filtro por lote (solapa Actividades). */
  lots?: { id: string; name: string }[];
  /** Cuántas hay de cada estado en las pastillas: solo cuando `activities` es el total y no un recorte. */
  showCounts?: boolean;
  defaultPageSize?: (typeof PAGE_SIZES)[number];
}

/**
 * Actividades del campo (la tabla "Needs your attention" de la referencia Careflow), en la solapa Actividades: filtro
 * por estado en pastillas, por lote y búsqueda arriba, y la tabla con actividad, fecha, lote,
 * responsable y estado. Quien puede editar una actividad la pasa al paso siguiente con el botón de la fila, a otro
 * estado desde "⋯", o elige varias con las casillas y las pasa juntas desde la barra flotante. Abajo, las filas por
 * página y la paginación.
 */
export default function ActivityTable({
  activities,
  pendingId,
  onChangeStatus,
  onChangeStatusMany,
  emptyAction,
  lots,
  showCounts = false,
  defaultPageSize = 5,
}: ActivityTableProps) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<string>(ALL);
  const [lotId, setLotId] = useState<string>(ALL);
  const [newestFirst, setNewestFirst] = useState(true);
  const [pageSize, setPageSize] = useState<number>(defaultPageSize);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkPending, setBulkPending] = useState(false);

  // Todo menos el estado: sobre esto se cuentan las pastillas y después se filtra por estado.
  const matching = useMemo(() => {
    const text = query.trim().toLowerCase();
    const direction = newestFirst ? 1 : -1;
    return [...activities]
      .sort(
        (a, b) =>
          (b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)) * direction
      )
      .filter((activity) => lotId === ALL || activity.lot?.id === lotId)
      .filter(
        (activity) =>
          !text ||
          [
            activity.title,
            ACTIVITY_TYPE_LABEL[activity.type],
            activity.lot?.name ?? 'Todo el campo',
            activity.author.name,
          ].some((value) => value.toLowerCase().includes(text))
      );
  }, [activities, query, lotId, newestFirst]);

  const rows = useMemo(
    () => matching.filter((activity) => status === ALL || activity.status === status),
    [matching, status]
  );

  const countOf = (option: string) =>
    option === ALL ? matching.length : matching.filter((a) => a.status === option).length;

  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageRows = rows.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const firstRow = rows.length === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const lastRow = Math.min(currentPage * pageSize, rows.length);

  // Al buscar, filtrar o cambiar las filas por página se vuelve a la primera.
  useEffect(() => setPage(1), [query, status, lotId, pageSize]);

  // La selección vive sobre las actividades que existen: si una desaparece o deja de ser editable, sale.
  useEffect(() => {
    setSelected((current) => {
      const editable = new Set(activities.filter((a) => a.canEdit).map((a) => a.id));
      const next = new Set([...current].filter((id) => editable.has(id)));
      return next.size === current.size ? current : next;
    });
  }, [activities]);

  const selectableOnPage = pageRows.filter((activity) => activity.canEdit);
  const pageSelectedCount = selectableOnPage.filter((a) => selected.has(a.id)).length;
  const allOnPage = selectableOnPage.length > 0 && pageSelectedCount === selectableOnPage.length;
  const someOnPage = pageSelectedCount > 0 && !allOnPage;
  const selectedActivities = activities.filter((activity) => selected.has(activity.id));

  const toggleRow = (id: string) =>
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const togglePage = () =>
    setSelected((current) => {
      const next = new Set(current);
      for (const activity of selectableOnPage) {
        if (allOnPage) next.delete(activity.id);
        else next.add(activity.id);
      }
      return next;
    });

  const clearSelection = () => setSelected(new Set());

  const changeSelected = async (next: FarmActivityStatus) => {
    setBulkPending(true);
    await onChangeStatusMany(
      selectedActivities.filter((activity) => activity.status !== next),
      next
    );
    setBulkPending(false);
    clearSelection();
  };

  /** Paso siguiente y "⋯" de una actividad editable: los usan la tabla y la lista del celular. */
  const rowActions = (activity: FarmActivity) => (
    <>
      {activity.canEdit && NEXT_STEP[activity.status] && (
        <Button
          type="button"
          variant="outline"
          size="xs"
          className="mr-1"
          disabled={pendingId === activity.id}
          onClick={() => onChangeStatus(activity, NEXT_STEP[activity.status]!.status)}
        >
          {NEXT_STEP[activity.status]!.label}
        </Button>
      )}
      {activity.canEdit && (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <IconButton
                variant="ghost"
                size="sm"
                shape="round"
                disabled={pendingId === activity.id}
                aria-label={`Cambiar estado de ${activity.title}`}
              />
            }
          >
            <MdMoreHoriz aria-hidden />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-44">
            {ACTIVITY_STATUS_OPTIONS.filter((s) => s !== activity.status).map((next) => (
              <DropdownMenuItem key={next} onClick={() => onChangeStatus(activity, next)}>
                Pasar a {ACTIVITY_STATUS_LABEL[next].toLowerCase()}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </>
  );

  if (activities.length === 0) {
    return (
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
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <ToggleGroup
            aria-label="Filtrar por estado"
            value={[status]}
            onValueChange={(next) => setStatus((next[0] as string | undefined) ?? ALL)}
          >
            {[ALL, ...ACTIVITY_STATUS_OPTIONS].map((option) => (
              <ToggleGroupItem key={option} value={option} size="sm">
                {option === ALL ? 'Todas' : ACTIVITY_STATUS_LABEL[option as FarmActivityStatus]}
                {showCounts && <span className="tabular-nums">{countOf(option)}</span>}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          {lots && lots.length > 0 && (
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
        </div>
        <div className="w-full sm:w-56">
          <SearchInput
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onClear={() => setQuery('')}
            placeholder="Buscar"
            aria-label="Buscar actividades"
            className="rounded-full"
          />
        </div>
      </div>

      <ul aria-label="Actividades" className="divide-border flex flex-col divide-y md:hidden">
        {pageRows.length > 0 ? (
          pageRows.map((activity) => {
            const TypeIcon = TYPE_ICON[activity.type];
            return (
              <li key={activity.id} className="flex gap-3 py-3">
                <span className="bg-surface-sunken text-foreground flex size-9 shrink-0 items-center justify-center rounded-full">
                  <TypeIcon size={17} aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-body text-foreground font-semibold">{activity.title}</p>
                  <p className="text-body-sm text-muted-foreground tabular-nums">
                    {activity.lot?.name ?? 'Todo el campo'} · {formatDay(activity.date)} ·{' '}
                    {activity.author.name}
                  </p>
                  <div className="mt-2 flex items-center gap-2">
                    <Checkbox
                      checked={selected.has(activity.id)}
                      disabled={!activity.canEdit}
                      onCheckedChange={() => toggleRow(activity.id)}
                      aria-label={`Elegir ${activity.title}`}
                    />
                    <Badge variant={STATUS_BADGE[activity.status]}>
                      <BadgeDot />
                      {ACTIVITY_STATUS_LABEL[activity.status]}
                    </Badge>
                    <span className="ml-auto flex items-center">{rowActions(activity)}</span>
                  </div>
                </div>
              </li>
            );
          })
        ) : (
          <li className="text-body-sm text-muted-foreground py-6 text-center">
            No hay actividades con esa búsqueda o estado.
          </li>
        )}
      </ul>

      <div className="border-border overflow-x-auto rounded-xl border max-md:hidden">
        <Table density="compact">
          <TableHeader className="bg-surface-sunken">
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-10 pl-4">
                <Checkbox
                  checked={allOnPage}
                  indeterminate={someOnPage}
                  disabled={selectableOnPage.length === 0}
                  onCheckedChange={togglePage}
                  aria-label="Elegir todas las actividades de esta página"
                />
              </TableHead>
              <TableHead>Actividad</TableHead>
              <TableHead aria-sort={newestFirst ? 'descending' : 'ascending'}>
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  className="-ml-2"
                  onClick={() => setNewestFirst((current) => !current)}
                >
                  Fecha
                  {newestFirst ? (
                    <MdArrowDownward data-icon="inline-end" aria-hidden />
                  ) : (
                    <MdArrowUpward data-icon="inline-end" aria-hidden />
                  )}
                  <span className="sr-only">
                    {newestFirst
                      ? ', de la más nueva a la más vieja'
                      : ', de la más vieja a la más nueva'}
                  </span>
                </Button>
              </TableHead>
              <TableHead>Lote</TableHead>
              <TableHead>Responsable</TableHead>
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
                const isSelected = selected.has(activity.id);
                return (
                  <TableRow key={activity.id} data-state={isSelected ? 'selected' : undefined}>
                    <TableCell className="pl-4">
                      <Checkbox
                        checked={isSelected}
                        disabled={!activity.canEdit}
                        onCheckedChange={() => toggleRow(activity.id)}
                        aria-label={`Elegir ${activity.title}`}
                      />
                    </TableCell>
                    <TableCell>
                      <div className="flex max-w-36 items-center gap-2.5">
                        <span className="bg-surface-sunken text-foreground flex size-7 shrink-0 items-center justify-center rounded-full">
                          <TypeIcon size={15} aria-hidden />
                        </span>
                        <span className="min-w-0">
                          <span
                            className="text-foreground block truncate font-medium"
                            title={activity.title}
                          >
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
                    <TableCell>
                      <Badge variant={STATUS_BADGE[activity.status]}>
                        <BadgeDot />
                        {ACTIVITY_STATUS_LABEL[activity.status]}
                      </Badge>
                    </TableCell>
                    <TableCell className="pr-3 text-right whitespace-nowrap">
                      {rowActions(activity)}
                    </TableCell>
                  </TableRow>
                );
              })
            ) : (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={7} className="text-muted-foreground h-20 text-center">
                  No hay actividades con esa búsqueda o estado.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-muted-foreground flex items-center gap-2 text-sm">
          <label htmlFor="activity-page-size">Filas por página</label>
          <NativeSelect
            id="activity-page-size"
            size="sm"
            value={pageSize}
            onChange={(event) => setPageSize(Number(event.target.value))}
          >
            {PAGE_SIZES.map((size) => (
              <NativeSelectOption key={size} value={size}>
                {size}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          <span className="tabular-nums" aria-live="polite">
            {firstRow}–{lastRow} de {rows.length}
          </span>
        </div>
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

      <SelectionBar
        count={selected.size}
        noun={{ one: 'actividad elegida', other: 'actividades elegidas' }}
        onClear={clearSelection}
      >
        {ACTIVITY_STATUS_OPTIONS.filter((option) => option !== 'Started').map((option) => (
          <Button
            key={option}
            type="button"
            variant="outline"
            size="sm"
            disabled={bulkPending || selectedActivities.every((a) => a.status === option)}
            onClick={() => changeSelected(option)}
          >
            Pasar a {ACTIVITY_STATUS_LABEL[option].toLowerCase()}
          </Button>
        ))}
      </SelectionBar>
    </div>
  );
}

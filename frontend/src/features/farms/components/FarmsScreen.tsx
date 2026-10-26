'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { MdAdd, MdOutlineSearchOff } from 'react-icons/md';
import { toast } from '@/ui/components/Toaster';
import type { CreatedFarm, Workspace } from '@/core/models/farm.model';
import { ROUTES } from '@/shared/constants/routes';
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
import { ToggleGroup, ToggleGroupItem } from '@/ui/components/ToggleGroup';
import {
  FARMS_PAGE_SIZE,
  filterWorkspaces,
  sortWorkspaces,
  type FarmStatusFilter,
} from '../lib/farm-view';
import CreateFarmDrawer from './CreateFarmDrawer';
import FarmCard from './FarmCard';
import FarmsEmpty from './FarmsEmpty';
import FarmsHeader from './FarmsHeader';
import FarmsStats from './FarmsStats';
import InviteMembersDrawer, { type InviteTarget } from './InviteMembersDrawer';

const STATUS_OPTIONS: { value: FarmStatusFilter; label: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: 'active', label: 'En uso' },
  { value: 'archived', label: 'Archivados' },
];

interface FarmsScreenProps {
  workspaces: Workspace[];
  viewer: 'Producer' | 'Professional';
  /** Llega con `?nuevo=1` (el "+" de "Mis campos" en el sidebar): el panel de alta arranca abierto. */
  startCreating?: boolean;
  /** Avisos y ayuda del marco (los pasa la página): van en la fila del título. */
  toolbar?: ReactNode;
}

/**
 * Lista de campos, pensada para entrar sin scroll en escritorio: el título con el botón principal, el resumen y hasta
 * seis cards. Con más campos aparecen la búsqueda, el filtro por estado y el paginador. El productor crea campos e
 * invita a su equipo; al crear uno, sigue directo a la invitación. El profesional ve los campos donde lo sumaron.
 */
export default function FarmsScreen({
  workspaces,
  viewer,
  startCreating = false,
  toolbar,
}: FarmsScreenProps) {
  const router = useRouter();
  const isProducer = viewer === 'Producer';
  const [creating, setCreating] = useState(false);
  const [inviting, setInviting] = useState<InviteTarget | null>(null);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<FarmStatusFilter>('all');
  const [page, setPage] = useState(1);

  // También cuando ya estaba en Campos y toca el "+" del sidebar (misma pantalla, cambia solo la URL).
  useEffect(() => {
    if (startCreating && isProducer) setCreating(true);
  }, [startCreating, isProducer]);

  const sorted = useMemo(() => sortWorkspaces(workspaces), [workspaces]);
  const paged = workspaces.length > FARMS_PAGE_SIZE;
  const rows = useMemo(
    () => (paged ? filterWorkspaces(sorted, query, status) : sorted),
    [paged, sorted, query, status]
  );
  const pageCount = Math.max(1, Math.ceil(rows.length / FARMS_PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageRows = paged
    ? rows.slice((currentPage - 1) * FARMS_PAGE_SIZE, currentPage * FARMS_PAGE_SIZE)
    : rows;
  const firstRow = rows.length === 0 ? 0 : (currentPage - 1) * FARMS_PAGE_SIZE + 1;
  const lastRow = Math.min(currentPage * FARMS_PAGE_SIZE, rows.length);

  // Al buscar o filtrar se vuelve a la primera página.
  const search = (next: string) => {
    setQuery(next);
    setPage(1);
  };
  const filterBy = (next: FarmStatusFilter) => {
    setStatus(next);
    setPage(1);
  };
  const resetFilters = () => {
    search('');
    setStatus('all');
  };

  const closeCreate = () => {
    setCreating(false);
    // Sin el `?nuevo=1`, recargar la página no vuelve a abrir el panel.
    if (startCreating) router.replace(ROUTES.farms, { scroll: false });
  };

  const created = (farm: CreatedFarm) => {
    closeCreate();
    toast.success(`Creaste ${farm.name}`, { description: `Su ID es ${farm.publicId}.` });
    router.refresh();
    setInviting({ farmId: farm.id, name: farm.name });
  };

  const closeInvite = () => {
    setInviting(null);
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-4 pt-5 pb-6 lg:pt-4 lg:pb-0">
      <FarmsHeader
        viewer={viewer}
        toolbar={toolbar}
        action={
          isProducer &&
          workspaces.length > 0 && (
            <Button type="button" className="max-lg:w-full" onClick={() => setCreating(true)}>
              <MdAdd data-icon="inline-start" size={18} aria-hidden />
              Nuevo campo
            </Button>
          )
        }
      />

      {workspaces.length === 0 ? (
        <FarmsEmpty viewer={viewer} onCreate={isProducer ? () => setCreating(true) : undefined} />
      ) : (
        <>
          <FarmsStats workspaces={workspaces} />

          {paged && (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="w-full sm:w-80">
                <SearchInput
                  value={query}
                  onChange={(event) => search(event.target.value)}
                  onClear={() => search('')}
                  placeholder="Buscar por nombre o ID"
                  aria-label="Buscar campos"
                />
              </div>
              <ToggleGroup
                aria-label="Estado del campo"
                value={[status]}
                onValueChange={(next) =>
                  filterBy((next[0] as FarmStatusFilter | undefined) ?? 'all')
                }
              >
                {STATUS_OPTIONS.map((option) => (
                  <ToggleGroupItem key={option.value} value={option.value} size="sm">
                    {option.label}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>
          )}

          {pageRows.length > 0 ? (
            <ul aria-label="Campos" className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {pageRows.map((workspace) => (
                <li key={workspace.farmId} className="min-w-0">
                  <FarmCard
                    workspace={workspace}
                    onInvite={
                      isProducer && workspace.archivedAt === null
                        ? () => setInviting({ farmId: workspace.farmId, name: workspace.name })
                        : undefined
                    }
                  />
                </li>
              ))}
            </ul>
          ) : (
            <Card className="flex min-h-90 lg:min-h-105">
              <Empty>
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <MdOutlineSearchOff aria-hidden />
                  </EmptyMedia>
                  <EmptyTitle>
                    {query.trim()
                      ? `Ningún campo coincide con “${query.trim()}”`
                      : 'No hay campos con este filtro'}
                  </EmptyTitle>
                  <EmptyDescription>
                    Probá con otro nombre, con el ID del campo o cambiá el filtro.
                  </EmptyDescription>
                </EmptyHeader>
                <EmptyContent>
                  <Button type="button" variant="outline" onClick={resetFilters}>
                    Ver todos los campos
                  </Button>
                </EmptyContent>
              </Empty>
            </Card>
          )}

          {paged && pageCount > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-muted-foreground text-sm tabular-nums" aria-live="polite">
                {firstRow}–{lastRow} de {rows.length} campos
              </span>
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
                          aria-current={item === currentPage ? 'page' : undefined}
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
            </div>
          )}
        </>
      )}

      {isProducer && (
        <>
          <CreateFarmDrawer open={creating} onClose={closeCreate} onCreated={created} />
          <InviteMembersDrawer target={inviting} onClose={closeInvite} />
        </>
      )}
    </div>
  );
}

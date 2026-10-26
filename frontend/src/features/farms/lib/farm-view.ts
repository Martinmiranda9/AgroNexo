import type { FarmCandidate, FarmMember, Workspace } from '@/core/models/farm.model';

type Person = Pick<FarmMember | FarmCandidate, 'firstName' | 'lastName'>;

export const fullName = (person: Person): string => `${person.firstName} ${person.lastName}`.trim();

export const initialsOf = (person: Person): string =>
  `${person.firstName[0] ?? ''}${person.lastName[0] ?? ''}`.toUpperCase() || 'P';

const hectaresFormat = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 1 });

/** "350 ha"; sin hectáreas cargadas, `null` (no se muestra un "0 ha" que confunde). */
export function hectaresLabel(hectares: number): string | null {
  return hectares > 0 ? `${hectaresFormat.format(hectares)} ha` : null;
}

/** "Sin equipo todavía", "1 profesional", "3 profesionales". */
export function teamCaption(workspace: Pick<Workspace, 'members'>): string {
  const count = workspace.members.length;
  if (count === 0) return 'Sin equipo todavía';
  return count === 1 ? '1 profesional' : `${count} profesionales`;
}

/** Campos en uso primero (por nombre) y los archivados al final. */
export function sortWorkspaces(workspaces: Workspace[]): Workspace[] {
  return [...workspaces].sort(
    (a, b) =>
      Number(a.archivedAt !== null) - Number(b.archivedAt !== null) ||
      a.name.localeCompare(b.name, 'es')
  );
}

/** "ID 200001 · 350 ha · Tandil, Buenos Aires": lo que haya cargado (la ubicación sale del perímetro dibujado). */
export function farmMeta(
  workspace: Pick<Workspace, 'publicId' | 'totalHectares' | 'locality' | 'province'>
): string {
  const place = [workspace.locality, workspace.province].filter(Boolean).join(', ');
  return [`ID ${workspace.publicId}`, hectaresLabel(workspace.totalHectares), place]
    .filter(Boolean)
    .join(' · ');
}

/** Campos por página en la lista; la búsqueda, el filtro y el paginador aparecen recién cuando hay más. */
export const FARMS_PAGE_SIZE = 6;

export type FarmStatusFilter = 'all' | 'active' | 'archived';

const normalized = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();

/** Filtra por estado y por nombre o ID (sin distinguir mayúsculas ni tildes). */
export function filterWorkspaces(
  workspaces: Workspace[],
  query: string,
  status: FarmStatusFilter
): Workspace[] {
  const text = normalized(query);
  return workspaces.filter((workspace) => {
    const archived = workspace.archivedAt !== null;
    if (status === 'active' && archived) return false;
    if (status === 'archived' && !archived) return false;
    return (
      !text ||
      normalized(workspace.name).includes(text) ||
      String(workspace.publicId).includes(text)
    );
  });
}

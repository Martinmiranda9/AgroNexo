import Link from 'next/link';
import { MdOutlineAgriculture, MdOutlinePersonAddAlt } from 'react-icons/md';
import type { Workspace } from '@/core/models/farm.model';
import { professionalRoleLabel } from '@/shared/constants/roles';
import { farmRoute } from '@/shared/constants/routes';
import { cn } from '@/shared/utils/cn';
import { AvatarGroup, InitialsAvatar } from '@/ui/components/Avatar';
import { Badge } from '@/ui/components/Badge';
import { Button } from '@/ui/components/Button';
import { Card } from '@/ui/components/Card';
import FieldShape, { hasFieldShape } from '@/ui/components/FieldShape';
import IconContainer from '@/ui/components/IconContainer';
import { farmMeta, fullName, initialsOf, teamCaption } from '../lib/farm-view';

/** Caras visibles del equipo; el resto se resume en el texto de al lado. */
const MAX_FACES = 4;

interface FarmCardProps {
  workspace: Workspace;
  /** Solo el productor dueño, con el campo en uso. */
  onInvite?: () => void;
}

/**
 * Un campo en la lista: arriba la miniatura del perímetro y debajo el nombre, ID, hectáreas y ubicación, la
 * descripción y las caras del equipo. Toda la card abre el tablero. El productor tiene a mano "Invitar"; el
 * profesional ve de quién es el campo.
 */
export default function FarmCard({ workspace: w, onInvite }: FarmCardProps) {
  const archived = w.archivedAt !== null;
  const isOwner = w.viewerRole === 'Owner';
  const faces = w.members.slice(0, MAX_FACES);
  const hasShape = hasFieldShape(w.locationCoordinates);

  return (
    <Card
      interactive
      className={cn('relative flex h-full flex-col overflow-hidden', archived && 'bg-background')}
    >
      <div
        className={cn(
          'border-border flex shrink-0 items-center justify-center border-b',
          // Sin perímetro, la franja se achica: no hay silueta que mostrar.
          hasShape ? 'h-20' : 'h-11',
          archived ? 'bg-muted' : 'bg-background'
        )}
      >
        {hasShape ? (
          <FieldShape
            points={w.locationCoordinates ?? []}
            tone={archived ? 'muted' : 'brand'}
            label={`Perímetro de ${w.name}`}
          />
        ) : (
          <p className="text-caption text-muted-foreground flex items-center gap-2">
            <IconContainer size="sm">
              <MdOutlineAgriculture size={16} aria-hidden />
            </IconContainer>
            Sin perímetro dibujado
          </p>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <header className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-body tracking-heading text-foreground truncate font-semibold">
              {/* El link se estira sobre la card: toda la card abre el tablero, y el botón de invitar queda por encima. */}
              <Link
                href={farmRoute(w.farmId)}
                className="focus-visible:outline-ring rounded-sm after:absolute after:inset-0 after:content-[''] focus-visible:outline-2"
              >
                {w.name}
              </Link>
            </h2>
            <p className="text-caption text-muted-foreground font-medium tabular-nums">
              {farmMeta(w)}
            </p>
            {!isOwner && w.producerName && (
              <p className="text-caption text-sage-800">De {w.producerName}</p>
            )}
          </div>
          {archived && <Badge variant="secondary">Archivado</Badge>}
        </header>

        {w.description && (
          <p className="text-body-sm text-sage-800 line-clamp-2">{w.description}</p>
        )}

        <footer className="border-border mt-auto flex items-center justify-between gap-3 border-t pt-3">
          <div className="flex min-w-0 items-center gap-2">
            {faces.length > 0 && (
              <AvatarGroup aria-hidden>
                {faces.map((member) => (
                  <InitialsAvatar
                    key={member.id}
                    initials={initialsOf(member)}
                    size="sm"
                    tone="tint"
                  />
                ))}
              </AvatarGroup>
            )}
            <p className="text-body-sm text-sage-800 truncate">
              {teamCaption(w)}
              {/* Para lectores de pantalla, quiénes son (las caras son decorativas). */}
              {w.members.length > 0 && (
                <span className="sr-only">
                  :{' '}
                  {w.members
                    .map((m) => `${fullName(m)} (${professionalRoleLabel(m.role)})`)
                    .join(', ')}
                </span>
              )}
            </p>
          </div>

          {onInvite && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={onInvite}
              aria-label={`Invitar profesionales a ${w.name}`}
              className="relative z-10"
            >
              <MdOutlinePersonAddAlt data-icon="inline-start" aria-hidden />
              Invitar
            </Button>
          )}
        </footer>
      </div>
    </Card>
  );
}

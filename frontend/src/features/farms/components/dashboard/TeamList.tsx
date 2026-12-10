import type { ReactNode } from 'react';
import { MdCheckCircle, MdWhatsapp } from 'react-icons/md';
import type { FarmContact, FarmMember } from '@/core/models/farm.model';
import { professionalRoleLabel } from '@/shared/constants/roles';
import { InitialsAvatar } from '@/ui/components/Avatar';
import { Badge, BadgeDot } from '@/ui/components/Badge';
import { Button } from '@/ui/components/Button';
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from '@/ui/components/Item';
import { fullName, initialsOf } from '../../lib/farm-view';

interface TeamListProps {
  producerName: string;
  members: FarmMember[];
  /** Contacto del productor: lo ve el profesional del equipo, para escribirle por WhatsApp. */
  producerContact: FarmContact | null;
  /** Para el productor: invitar a más profesionales. */
  action?: ReactNode;
}

/** Chat de WhatsApp con el productor (wa.me pide el número solo con dígitos). */
const whatsappHref = (phone: string) => `https://wa.me/${phone.replace(/\D/g, '')}`;

const initialsFromName = (name: string) => {
  const parts = name.trim().split(/\s+/);
  return `${parts[0]?.[0] ?? ''}${parts[1]?.[0] ?? ''}`.toUpperCase() || 'P';
};

/**
 * Pestaña Equipo de la card de detalle: el productor primero y cada profesional con su profesión, especialidad y si
 * tiene la matrícula verificada. Sin contactos entre profesionales; el profesional sí ve el WhatsApp del productor.
 */
export default function TeamList({
  producerName,
  members,
  producerContact,
  action,
}: TeamListProps) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-body-sm text-muted-foreground">
          El productor y{' '}
          {members.length === 1 ? '1 profesional' : `${members.length} profesionales`}. Los
          contactos no se comparten entre profesionales.
        </p>
        {action}
      </div>

      <ItemGroup className="grid max-h-[22rem] overflow-auto p-0.5 sm:grid-cols-2 xl:grid-cols-3">
        <Item size="sm">
          <ItemMedia>
            <InitialsAvatar initials={initialsFromName(producerName)} size="sm" tone="solid" />
          </ItemMedia>
          <ItemContent>
            <ItemTitle>{producerName}</ItemTitle>
            <ItemDescription>Dueño del campo</ItemDescription>
          </ItemContent>
          <ItemActions>
            {producerContact && (
              <Button
                render={
                  <a
                    href={whatsappHref(producerContact.phoneNumber)}
                    target="_blank"
                    rel="noreferrer"
                  />
                }
                nativeButton={false}
                variant="secondary"
                size="sm"
              >
                <MdWhatsapp data-icon="inline-start" aria-hidden />
                Escribir
              </Button>
            )}
            <Badge variant="default">Productor</Badge>
          </ItemActions>
        </Item>
        {members.map((member) => (
          <Item key={member.id} size="sm">
            <ItemMedia>
              <InitialsAvatar initials={initialsOf(member)} size="sm" tone="tint" />
            </ItemMedia>
            <ItemContent>
              <ItemTitle>{fullName(member)}</ItemTitle>
              <ItemDescription>
                {professionalRoleLabel(member.role)}
                {member.specialty && ` · ${member.specialty}`}
              </ItemDescription>
            </ItemContent>
            <ItemActions>
              {member.isVerified ? (
                <Badge variant="success">
                  <MdCheckCircle data-icon="inline-start" aria-hidden />
                  Verificado
                </Badge>
              ) : (
                <Badge variant="warning">
                  <BadgeDot />
                  Sin verificar
                </Badge>
              )}
            </ItemActions>
          </Item>
        ))}
        {members.length === 0 && (
          <Item size="sm">
            <ItemContent>
              <ItemDescription>Todavía no hay profesionales en este campo.</ItemDescription>
            </ItemContent>
          </Item>
        )}
      </ItemGroup>
    </div>
  );
}

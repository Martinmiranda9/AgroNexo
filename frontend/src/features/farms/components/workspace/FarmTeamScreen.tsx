'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { MdOutlinePersonAddAlt, MdOutlineSearch } from 'react-icons/md';
import type { FarmDashboard } from '@/core/models/farm-dashboard.model';
import { professionalRoleLabel } from '@/shared/constants/roles';
import { ROUTES } from '@/shared/constants/routes';
import { Badge } from '@/ui/components/Badge';
import { Button } from '@/ui/components/Button';
import { Card } from '@/ui/components/Card';
import { Item, ItemActions, ItemContent, ItemGroup, ItemTitle } from '@/ui/components/Item';
import TeamList from '../dashboard/TeamList';
import InviteMembersDrawer from '../InviteMembersDrawer';
import FarmWorkspaceFrame from './FarmWorkspaceFrame';

interface FarmTeamScreenProps {
  dashboard: FarmDashboard;
  toolbar?: ReactNode;
}

/**
 * Solapa Equipo: el productor y los profesionales del campo, con su profesión, especialidad y si están verificados, y
 * al lado cuántos hay de cada profesión. Solo el productor dueño invita; los contactos no se comparten entre
 * profesionales.
 */
export default function FarmTeamScreen({ dashboard, toolbar }: FarmTeamScreenProps) {
  const router = useRouter();
  const [inviting, setInviting] = useState(false);

  const { workspace } = dashboard;
  const canManage = workspace.viewerRole === 'Owner' && workspace.archivedAt === null;

  const roles = Object.entries(
    workspace.members.reduce<Record<string, number>>((counts, member) => {
      const label = professionalRoleLabel(member.role);
      counts[label] = (counts[label] ?? 0) + 1;
      return counts;
    }, {})
  );

  return (
    <FarmWorkspaceFrame
      workspace={workspace}
      campaigns={dashboard.campaigns}
      selectedCampaignId={dashboard.selectedCampaignId}
      section="team"
      toolbar={toolbar}
      primaryAction={
        canManage
          ? {
              label: 'Invitar profesional',
              icon: <MdOutlinePersonAddAlt data-icon="inline-start" size={18} aria-hidden />,
              onClick: () => setInviting(true),
            }
          : undefined
      }
    >
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        <Card className="flex min-w-0 flex-col gap-3 p-4">
          <h2 className="text-body text-foreground font-semibold">Equipo del campo</h2>
          <TeamList
            producerName={workspace.producerName}
            members={workspace.members}
            producerContact={workspace.producerContact}
          />
        </Card>

        <Card className="flex flex-col gap-3 p-4">
          <div>
            <h2 className="text-body text-foreground font-semibold">Roles en el equipo</h2>
            <p className="text-caption text-muted-foreground mt-0.5 tabular-nums">
              {workspace.members.length === 1
                ? '1 profesional'
                : `${workspace.members.length} profesionales`}
            </p>
          </div>
          {roles.length > 0 && (
            <ItemGroup>
              {roles.map(([label, count]) => (
                <Item key={label} size="sm" variant="muted">
                  <ItemContent>
                    <ItemTitle>{label}</ItemTitle>
                  </ItemContent>
                  <ItemActions>
                    <Badge variant="secondary" className="tabular-nums">
                      {count}
                    </Badge>
                  </ItemActions>
                </Item>
              ))}
            </ItemGroup>
          )}
          {canManage && (
            <Button
              render={<Link href={ROUTES.matchDiscovery} />}
              nativeButton={false}
              variant="outline"
              size="sm"
              className="self-start"
            >
              <MdOutlineSearch data-icon="inline-start" aria-hidden />
              Buscar otro profesional
            </Button>
          )}
        </Card>
      </div>

      {canManage && (
        <InviteMembersDrawer
          target={inviting ? { farmId: workspace.farmId, name: workspace.name } : null}
          onClose={() => {
            setInviting(false);
            router.refresh();
          }}
        />
      )}
    </FarmWorkspaceFrame>
  );
}

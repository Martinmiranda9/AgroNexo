'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { MdAdd, MdOutlineAgriculture, MdOutlineInfo } from 'react-icons/md';
import type { FarmDashboard } from '@/core/models/farm-dashboard.model';
import type { CampaignHarvest, HarvestEntry } from '@/core/models/harvest.model';
import { farmSectionRoute } from '@/shared/constants/routes';
import { Alert, AlertDescription } from '@/ui/components/Alert';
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
import { StatCard } from '@/ui/components/StatCard';
import { toast } from '@/ui/components/Toaster';
import { cropLabel, numberLabel } from '../../lib/dashboard-view';
import { isHarvested, kgPerHaLabel, tonnesLabel } from '../../lib/harvest-view';
import FarmWorkspaceFrame from '../workspace/FarmWorkspaceFrame';
import HarvestDrawer from './HarvestDrawer';
import HarvestTable from './HarvestTable';

/** Por cultivo: kg/ha promedio y cuánto se cosechó de lo planificado; al final, los cultivos ya cosechados. */
function HarvestStats({ harvest }: { harvest: CampaignHarvest }) {
  const harvestedCount = harvest.entries.filter(isHarvested).length;
  const totalKg = harvest.crops.reduce((sum, crop) => sum + crop.totalYieldKg, 0);

  return (
    <div className="grid min-w-0 grid-cols-2 gap-4 lg:grid-cols-4">
      {harvest.crops.slice(0, 3).map((crop) => (
        <StatCard
          key={crop.crop}
          density="compact"
          className="p-4"
          label={cropLabel(crop.crop)}
          value={crop.yieldKgPerHa !== null ? kgPerHaLabel(crop.yieldKgPerHa) : '—'}
          description={
            <span className="tabular-nums">
              {tonnesLabel(crop.totalYieldKg)} en {numberLabel(crop.harvestedHectares)} de{' '}
              {numberLabel(crop.plannedHectares)} ha
            </span>
          }
        />
      ))}
      <StatCard
        density="compact"
        className="p-4"
        label="Cultivos cosechados"
        value={`${harvestedCount} de ${harvest.entries.length}`}
        description={<span className="tabular-nums">{tonnesLabel(totalKg)} en la campaña</span>}
      />
    </div>
  );
}

interface FarmHarvestScreenProps {
  dashboard: FarmDashboard;
  /** `null` si el campo no tiene campañas. */
  harvest: CampaignHarvest | null;
  toolbar?: ReactNode;
}

/**
 * Solapa Cosecha: el rinde por lote de la campaña elegida (ha, producción, kg/ha contra el esperado y humedad). Sale de
 * las órdenes de cosecha finalizadas o de la carga a mano, que manda. Lo ve todo el equipo; cargan a mano el productor
 * y el agrónomo.
 */
export default function FarmHarvestScreen({ dashboard, harvest, toolbar }: FarmHarvestScreenProps) {
  const router = useRouter();
  const [editing, setEditing] = useState<HarvestEntry | null>(null);

  const { workspace } = dashboard;
  const canEdit = harvest?.canEdit ?? false;
  const entries = harvest?.entries ?? [];
  const firstPending = entries.find((e) => !isHarvested(e)) ?? entries[0] ?? null;

  const saved = (message: string) => {
    setEditing(null);
    toast.success(message);
    router.refresh();
  };

  return (
    <FarmWorkspaceFrame
      workspace={workspace}
      campaigns={dashboard.campaigns}
      selectedCampaignId={dashboard.selectedCampaignId}
      section="harvest"
      toolbar={toolbar}
      primaryAction={
        canEdit && firstPending
          ? {
              label: 'Cargar cosecha',
              icon: <MdAdd data-icon="inline-start" size={18} aria-hidden />,
              onClick: () => setEditing(firstPending),
            }
          : undefined
      }
    >
      {harvest && !canEdit && entries.length > 0 && (
        <Alert variant="info">
          <MdOutlineInfo aria-hidden />
          <AlertDescription>
            Ves la cosecha de la campaña. La cargan el productor y el ingeniero agrónomo.
          </AlertDescription>
        </Alert>
      )}

      {!harvest ? (
        <Card className="p-4">
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <MdOutlineAgriculture aria-hidden />
              </EmptyMedia>
              <EmptyTitle>Todavía no hay campañas</EmptyTitle>
              <EmptyDescription>
                La cosecha se carga por campaña. Cuando haya una, vas a ver el rinde de cada lote
                acá.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        </Card>
      ) : entries.length === 0 ? (
        <Card className="p-4">
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <MdOutlineAgriculture aria-hidden />
              </EmptyMedia>
              <EmptyTitle>
                La campaña {harvest.campaignName} no tiene cultivos planificados
              </EmptyTitle>
              <EmptyDescription>
                El rinde se arma con el plan: cargá qué se siembra en cada lote en la solapa
                Campaña.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button
                variant="outline"
                render={
                  <Link
                    href={farmSectionRoute(workspace.farmId, 'plan', dashboard.selectedCampaignId)}
                  />
                }
              >
                Ir a Campaña
              </Button>
            </EmptyContent>
          </Empty>
        </Card>
      ) : (
        <>
          <HarvestStats harvest={harvest} />

          <Card className="flex min-w-0 flex-col gap-3 p-4">
            <div className="flex flex-col gap-1">
              <h2 className="text-body text-foreground font-semibold">Rinde por lote</h2>
              <p className="text-body-sm text-muted-foreground">
                Sale de las órdenes de cosecha finalizadas. Si cargás la cosecha a mano, manda esa.
              </p>
            </div>
            <HarvestTable entries={entries} onEdit={canEdit ? setEditing : undefined} />
          </Card>
        </>
      )}

      {harvest && canEdit && (
        <HarvestDrawer
          farmId={workspace.farmId}
          harvest={harvest}
          entry={editing}
          onClose={() => setEditing(null)}
          onSaved={saved}
        />
      )}
    </FarmWorkspaceFrame>
  );
}

'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import {
  MdAdd,
  MdCallMerge,
  MdOutlineFileUpload,
  MdOutlineInfo,
  MdOutlineMap,
  MdOutlinePriorityHigh,
} from 'react-icons/md';
import type { FarmDashboard, Lot } from '@/core/models/farm-dashboard.model';
import type { GeoPoint } from '@/core/models/farm.model';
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
import { StatStrip, StatStripItem } from '@/ui/components/StatStrip';
import { toast } from '@/ui/components/Toaster';
import { ToggleGroup, ToggleGroupItem } from '@/ui/components/ToggleGroup';
import { numberLabel } from '../../lib/dashboard-view';
import { drawnLotShapes, openRing } from '../../lib/lot-geometry';
import LotDetailsDialog from '../dashboard/LotDetailsDialog';
import LotDrawer, { type LotDrawerMode } from '../dashboard/LotDrawer';
import LotsTable from '../dashboard/LotsTable';
import ImportLotsDrawer from '../lots/ImportLotsDrawer';
import LotTagsDrawer, { type LotTagsTarget } from '../lots/LotTagsDrawer';
import MergeLotsDrawer from '../lots/MergeLotsDrawer';
import SplitLotDrawer from '../lots/SplitLotDrawer';
import LazyFieldMap from '../map/LazyFieldMap';
import FarmWorkspaceFrame from './FarmWorkspaceFrame';

const NO_PERIMETER: GeoPoint[] = [];
/** Filtro de etiqueta: todos los lotes. */
const ALL_TAGS = 'all';
/** Se unifican al menos 2 lotes. */
const MERGE_MIN_LOTS = 2;

interface FarmLotsScreenProps {
  dashboard: FarmDashboard;
  toolbar?: ReactNode;
}

/**
 * Solapa Lotes: el mapa del campo con todos los lotes dibujados y, al lado, la lista con el cultivo, la etapa en la
 * campaña elegida y las etiquetas (con un filtro por etiqueta). Crean e importan lotes y les asignan etiquetas el
 * productor y el agrónomo del equipo; el cultivo, dividir, unificar y crear etiquetas son del productor. Los demás
 * profesionales solo miran.
 */
export default function FarmLotsScreen({ dashboard, toolbar }: FarmLotsScreenProps) {
  const router = useRouter();
  const [lotMode, setLotMode] = useState<LotDrawerMode | null>(null);
  const [viewedLot, setViewedLot] = useState<Lot | null>(null);
  const [importing, setImporting] = useState(false);
  const [merging, setMerging] = useState(false);
  const [splitLot, setSplitLot] = useState<Lot | null>(null);
  const [tagsTarget, setTagsTarget] = useState<LotTagsTarget | null>(null);
  const [tagFilter, setTagFilter] = useState<string>(ALL_TAGS);

  const { workspace, lots, kpis, lotTags } = dashboard;
  const archived = workspace.archivedAt !== null;
  const canManage = workspace.viewerRole === 'Owner' && !archived;
  const campaign = dashboard.campaigns.find((c) => c.id === dashboard.selectedCampaignId) ?? null;
  const perimeter = workspace.locationCoordinates ?? NO_PERIMETER;
  const unassigned = Math.max(0, kpis.totalHectares - kpis.lotHectares);

  const farmPerimeter = useMemo(() => openRing(perimeter), [perimeter]);
  const shapes = useMemo(() => drawnLotShapes(lots), [lots]);
  const hasMap = farmPerimeter.length >= 3 || shapes.length > 0;
  const lotsWithCrop = lots.filter((lot) =>
    lot.crops.some((crop) => crop.campaignId === dashboard.selectedCampaignId)
  ).length;

  const openNewLot = dashboard.canEditLots ? () => setLotMode({ kind: 'new' }) : undefined;
  // Dividir, unificar y crear etiquetas: el productor dueño con el campo sin archivar.
  const canReshape = canManage;
  const onEditTags = dashboard.canEditLots
    ? (lot: Lot) => setTagsTarget({ kind: 'lot', lot })
    : undefined;
  const onSplitLot = canReshape ? setSplitLot : undefined;

  // Una etiqueta que se borró deja de filtrar.
  const activeFilter = lotTags.some((tag) => tag.id === tagFilter) ? tagFilter : ALL_TAGS;
  const visibleLots =
    activeFilter === ALL_TAGS
      ? lots
      : lots.filter((lot) => lot.tags.some((tag) => tag.id === activeFilter));
  const tagCount = (tagId: string) =>
    lots.filter((lot) => lot.tags.some((tag) => tag.id === tagId)).length;

  const saved = (close: () => void) => (message: string) => {
    close();
    toast.success(message);
    router.refresh();
  };
  const onAddCrop =
    canManage && campaign ? (lot: Lot) => setLotMode({ kind: 'crop', lot }) : undefined;

  return (
    <FarmWorkspaceFrame
      workspace={workspace}
      campaigns={dashboard.campaigns}
      selectedCampaignId={dashboard.selectedCampaignId}
      section="lots"
      toolbar={toolbar}
      primaryAction={
        openNewLot && {
          label: 'Nuevo lote',
          icon: <MdAdd data-icon="inline-start" size={18} aria-hidden />,
          onClick: openNewLot,
        }
      }
      secondaryAction={
        openNewLot && {
          label: 'Importar KMZ/KML',
          icon: <MdOutlineFileUpload data-icon="inline-start" size={18} aria-hidden />,
          onClick: () => setImporting(true),
        }
      }
    >
      {!dashboard.canEditLots && (
        <Alert variant="info">
          <MdOutlineInfo aria-hidden />
          <AlertDescription>
            Ves los lotes del campo y sus etiquetas. Los cargan y corrigen el productor y el
            ingeniero agrónomo; dividir y unificar es solo del productor.
          </AlertDescription>
        </Alert>
      )}

      {lots.length > 0 && (
        <StatStrip aria-label="Resumen de los lotes">
          <StatStripItem label="Lotes" value={lots.length} />
          <StatStripItem
            label="Superficie en lotes"
            value={numberLabel(kpis.lotHectares)}
            unit="ha"
            description={`de ${numberLabel(kpis.totalHectares)} ha del campo`}
          />
          <StatStripItem
            label="Sin asignar"
            value={numberLabel(unassigned)}
            unit="ha"
            info="Hectáreas del campo que todavía no están en ningún lote."
          />
          <StatStripItem
            label="Con cultivo"
            value={lotsWithCrop}
            unit={`de ${lots.length}`}
            info={
              campaign
                ? `Lotes con un cultivo cargado en la campaña ${campaign.name}.`
                : 'Lotes con un cultivo cargado.'
            }
          />
        </StatStrip>
      )}

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card className="flex min-w-0 flex-col gap-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-body text-foreground font-semibold">Lotes</h2>
            {canReshape && lots.length >= MERGE_MIN_LOTS && (
              <Button type="button" variant="outline" size="sm" onClick={() => setMerging(true)}>
                <MdCallMerge data-icon="inline-start" aria-hidden />
                Unificar lotes
              </Button>
            )}
          </div>

          {lots.length > 0 && (lotTags.length > 0 || canManage) && (
            <div className="flex flex-wrap items-center gap-2">
              {lotTags.length > 0 && (
                <ToggleGroup
                  aria-label="Filtrar por etiqueta"
                  value={[activeFilter]}
                  onValueChange={(next) =>
                    setTagFilter((next[0] as string | undefined) ?? ALL_TAGS)
                  }
                >
                  <ToggleGroupItem value={ALL_TAGS} size="sm">
                    Todas <span className="tabular-nums">{lots.length}</span>
                  </ToggleGroupItem>
                  {lotTags.map((tag) => (
                    <ToggleGroupItem key={tag.id} value={tag.id} size="sm">
                      {tag.name} <span className="tabular-nums">{tagCount(tag.id)}</span>
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              )}
              {canManage && (
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  onClick={() => setTagsTarget({ kind: 'farm' })}
                >
                  Gestionar etiquetas
                </Button>
              )}
            </div>
          )}

          <LotsTable
            lots={visibleLots}
            campaignId={dashboard.selectedCampaignId}
            campaignName={campaign?.name ?? null}
            lotHectares={kpis.lotHectares}
            // Con lotes, "Nuevo lote" ya está arriba; acá solo en el estado vacío.
            onNewLot={lots.length === 0 ? openNewLot : undefined}
            onAddCrop={onAddCrop}
            onViewLot={setViewedLot}
            onEditTags={onEditTags}
            onSplitLot={onSplitLot}
            emptyFilter={
              visibleLots.length === 0 && lots.length > 0 ? (
                <Empty className="border-border rounded-lg border border-dashed">
                  <EmptyHeader>
                    <EmptyTitle>Ningún lote tiene esta etiqueta</EmptyTitle>
                    <EmptyDescription>Elegí otra etiqueta o mirá todos los lotes.</EmptyDescription>
                  </EmptyHeader>
                  <EmptyContent>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setTagFilter(ALL_TAGS)}
                    >
                      Ver todos
                    </Button>
                  </EmptyContent>
                </Empty>
              ) : undefined
            }
          />
          {lots.length > 0 && unassigned > 0 && (
            <Alert variant="warning">
              <MdOutlinePriorityHigh aria-hidden />
              <AlertDescription>
                <span className="tabular-nums">{numberLabel(unassigned)} ha</span> del campo todavía
                no están en ningún lote.
              </AlertDescription>
            </Alert>
          )}
        </Card>
        <Card className="flex min-w-0 flex-col gap-3 p-4">
          <div>
            <h2 className="text-body text-foreground font-semibold">Mapa del campo</h2>
            <p className="text-caption text-muted-foreground mt-0.5">
              Los bordes son una referencia visual: las hectáreas las declara quien carga el lote.
            </p>
          </div>
          {hasMap ? (
            <div className="h-80 lg:h-[30rem]">
              <LazyFieldMap
                size="fill"
                perimeter={farmPerimeter}
                shapes={shapes}
                aria-label={`Mapa de ${workspace.name} con sus lotes`}
              />
            </div>
          ) : (
            <Empty className="border-border rounded-lg border border-dashed">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <MdOutlineMap aria-hidden />
                </EmptyMedia>
                <EmptyTitle>Sin lotes en el mapa</EmptyTitle>
                <EmptyDescription>
                  Los lotes que se dibujen al cargarlos van a aparecer acá.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          )}
        </Card>
      </div>

      <LotDetailsDialog
        lot={viewedLot}
        lots={lots}
        perimeter={perimeter}
        campaignId={dashboard.selectedCampaignId}
        onClose={() => setViewedLot(null)}
      />

      {dashboard.canEditLots && (
        <>
          <ImportLotsDrawer
            open={importing}
            farmId={workspace.farmId}
            perimeter={perimeter}
            lots={lots}
            onClose={() => setImporting(false)}
            onSaved={saved(() => setImporting(false))}
          />
          <LotTagsDrawer
            target={tagsTarget}
            farmId={workspace.farmId}
            lots={lots}
            tags={lotTags}
            canManageTags={canManage}
            onTagsChanged={() => router.refresh()}
            onClose={() => setTagsTarget(null)}
            onSaved={saved(() => setTagsTarget(null))}
          />
        </>
      )}

      {canReshape && (
        <>
          <SplitLotDrawer
            lot={splitLot}
            farmId={workspace.farmId}
            lots={lots}
            perimeter={perimeter}
            onClose={() => setSplitLot(null)}
            onSaved={saved(() => setSplitLot(null))}
          />
          <MergeLotsDrawer
            open={merging}
            farmId={workspace.farmId}
            lots={lots}
            perimeter={perimeter}
            onClose={() => setMerging(false)}
            onSaved={saved(() => setMerging(false))}
          />
        </>
      )}

      {dashboard.canEditLots && (
        <LotDrawer
          mode={lotMode}
          farmId={workspace.farmId}
          campaign={campaign}
          perimeter={perimeter}
          lots={lots}
          farmHectares={workspace.totalHectares}
          canManageCrops={canManage}
          onClose={() => setLotMode(null)}
          onSaved={(message) => {
            setLotMode(null);
            toast.success(message);
            router.refresh();
          }}
        />
      )}
    </FarmWorkspaceFrame>
  );
}

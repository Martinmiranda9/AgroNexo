import type { ReactNode } from 'react';
import { MdAdd, MdMoreHoriz, MdOutlineGridOn, MdOutlineMap } from 'react-icons/md';
import type { Lot } from '@/core/models/farm-dashboard.model';
import { lotCountLabel } from '../../lib/plan-view';
import { Badge, BadgeDot } from '@/ui/components/Badge';
import { Button } from '@/ui/components/Button';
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
  CROP_PHASE_LABEL,
  cropLabel,
  formatDay,
  numberLabel,
} from '../../lib/dashboard-view';

interface LotsTableProps {
  lots: Lot[];
  campaignId: string | null;
  campaignName: string | null;
  /** Hectáreas en lotes, para la bajada. */
  lotHectares: number;
  /** Crear lotes: el productor dueño o el agrónomo del equipo, con el campo sin archivar. */
  onNewLot?: () => void;
  /** Cargar el cultivo de la campaña en un lote sin cultivo (el productor, con campaña elegida). */
  onAddCrop?: (lot: Lot) => void;
  onViewLot: (lot: Lot) => void;
  /** Elegir las etiquetas de un lote: el productor dueño o el agrónomo del equipo. */
  onEditTags?: (lot: Lot) => void;
  /** Dividir un lote en dos: solo el productor dueño. */
  onSplitLot?: (lot: Lot) => void;
  /** Hay un filtro por etiqueta y ningún lote lo cumple: en vez de la tabla, este aviso. */
  emptyFilter?: ReactNode;
}

/** Las etiquetas del lote, en pill neutra (no son estados). */
function LotTags({ lot }: { lot: Lot }) {
  if (lot.tags.length === 0) return <span className="text-muted-foreground">—</span>;
  return (
    <span className="flex flex-wrap gap-1">
      {lot.tags.map((tag) => (
        <Badge key={tag.id} variant="secondary">
          {tag.name}
        </Badge>
      ))}
    </span>
  );
}

interface LotActionsProps {
  lot: Lot;
  onEditTags?: (lot: Lot) => void;
  onSplitLot?: (lot: Lot) => void;
}

/** "⋯" de cada lote: etiquetas y dividir, según lo que pueda hacer quien mira. */
function LotActions({ lot, onEditTags, onSplitLot }: LotActionsProps) {
  if (!onEditTags && !onSplitLot) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <IconButton
            variant="ghost"
            size="sm"
            shape="round"
            aria-label={`Más acciones de ${lot.name}`}
          />
        }
      >
        <MdMoreHoriz aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
        {onEditTags && (
          <DropdownMenuItem onClick={() => onEditTags(lot)}>Etiquetas</DropdownMenuItem>
        )}
        {onSplitLot && (
          <DropdownMenuItem onClick={() => onSplitLot(lot)}>Dividir lote</DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * Pestaña Lotes de la card de detalle: cada lote con sus hectáreas, el cultivo y la etapa en la campaña elegida y la
 * última labor. "Ver lote" abre su dibujo en el mapa; a los lotes sin cultivo el productor les carga uno ahí mismo.
 */
export default function LotsTable({
  lots,
  campaignId,
  campaignName,
  lotHectares,
  onNewLot,
  onAddCrop,
  onViewLot,
  onEditTags,
  onSplitLot,
  emptyFilter,
}: LotsTableProps) {
  const newLotButton = onNewLot && (
    <Button type="button" variant="ghost" size="sm" onClick={onNewLot}>
      <MdAdd data-icon="inline-start" aria-hidden />
      Nuevo lote
    </Button>
  );

  if (lots.length === 0) {
    return (
      <Empty className="border-border rounded-xl border border-dashed">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <MdOutlineGridOn aria-hidden />
          </EmptyMedia>
          <EmptyTitle>Todavía no hay lotes</EmptyTitle>
          <EmptyDescription>
            {onNewLot
              ? 'Dividí el campo en lotes: dibujalos en el mapa para cargar cultivos y labores.'
              : 'El productor todavía no cargó lotes.'}
          </EmptyDescription>
        </EmptyHeader>
        {newLotButton && <EmptyContent>{newLotButton}</EmptyContent>}
      </Empty>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-body-sm text-muted-foreground">
          <span className="text-foreground font-medium tabular-nums">
            {numberLabel(lotHectares)} ha
          </span>{' '}
          en {lotCountLabel(lots.length)}
          {campaignName && ` · etapa en la campaña ${campaignName}`}
        </p>
        {newLotButton}
      </div>

      {emptyFilter}

      {!emptyFilter && (
        <ul aria-label="Lotes" className="divide-border flex flex-col divide-y md:hidden">
          {lots.map((lot) => {
            const crop = lot.crops.find((c) => c.campaignId === campaignId) ?? null;
            return (
              <li key={lot.id} className="flex flex-col gap-2 py-3">
                <div className="flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-body text-foreground font-semibold">{lot.name}</p>
                    <p className="text-body-sm text-muted-foreground tabular-nums">
                      {numberLabel(lot.hectares)} ha · {crop ? cropLabel(crop.crop) : 'Sin cultivo'}
                      {lot.lastLabor &&
                        ` · ${ACTIVITY_TYPE_LABEL[lot.lastLabor.type]} ${formatDay(lot.lastLabor.date)}`}
                    </p>
                  </div>
                  {crop && (
                    <Badge variant={crop.phase === 'Sowing' ? 'warning' : 'success'}>
                      <BadgeDot />
                      {CROP_PHASE_LABEL[crop.phase]}
                    </Badge>
                  )}
                  <IconButton
                    variant="ghost"
                    size="sm"
                    shape="round"
                    aria-label={`Ver lote ${lot.name}`}
                    onClick={() => onViewLot(lot)}
                  >
                    <MdOutlineMap aria-hidden />
                  </IconButton>
                  <LotActions lot={lot} onEditTags={onEditTags} onSplitLot={onSplitLot} />
                </div>
                {lot.tags.length > 0 && <LotTags lot={lot} />}
                {onAddCrop && !crop && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="self-start"
                    onClick={() => onAddCrop(lot)}
                  >
                    <MdAdd data-icon="inline-start" aria-hidden />
                    Cargar cultivo
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {!emptyFilter && (
        <div className="border-border max-h-[22rem] overflow-auto rounded-xl border max-md:hidden">
          <Table density="compact">
            <TableHeader className="bg-surface-sunken">
              <TableRow className="hover:bg-transparent">
                <TableHead className="pl-4">Lote</TableHead>
                <TableHead>Cultivo</TableHead>
                <TableHead>Etapa</TableHead>
                <TableHead>Última labor</TableHead>
                <TableHead>Etiquetas</TableHead>
                <TableHead className="w-10 pr-3">
                  <span className="sr-only">Acciones</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {lots.map((lot) => {
                const crop = lot.crops.find((c) => c.campaignId === campaignId) ?? null;
                const canAddCrop = onAddCrop && !crop;
                return (
                  <TableRow key={lot.id}>
                    <TableCell className="pl-4">
                      <span className="text-foreground block font-medium">{lot.name}</span>
                      <span className="text-caption text-muted-foreground block tabular-nums">
                        {numberLabel(lot.hectares)} ha
                      </span>
                    </TableCell>
                    <TableCell className={crop ? 'text-foreground' : 'text-muted-foreground'}>
                      {crop ? cropLabel(crop.crop) : 'Sin cultivo'}
                    </TableCell>
                    <TableCell>
                      {crop ? (
                        <Badge variant={crop.phase === 'Sowing' ? 'warning' : 'success'}>
                          <BadgeDot />
                          {CROP_PHASE_LABEL[crop.phase]}
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {lot.lastLabor ? (
                        <>
                          <span className="text-foreground block">
                            {ACTIVITY_TYPE_LABEL[lot.lastLabor.type]}
                          </span>
                          <span className="text-caption text-muted-foreground block tabular-nums">
                            {ACTIVITY_STATUS_LABEL[lot.lastLabor.status]} ·{' '}
                            {formatDay(lot.lastLabor.date)}
                          </span>
                        </>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <LotTags lot={lot} />
                    </TableCell>
                    <TableCell className="pr-3 text-right whitespace-nowrap">
                      {canAddCrop ? (
                        <>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="mr-1"
                            onClick={() => onAddCrop(lot)}
                          >
                            <MdAdd data-icon="inline-start" aria-hidden />
                            Cargar cultivo
                          </Button>
                          <IconButton
                            variant="ghost"
                            size="sm"
                            shape="round"
                            aria-label={`Ver lote ${lot.name}`}
                            onClick={() => onViewLot(lot)}
                          >
                            <MdOutlineMap aria-hidden />
                          </IconButton>
                        </>
                      ) : (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          aria-label={`Ver lote ${lot.name}`}
                          onClick={() => onViewLot(lot)}
                        >
                          <MdOutlineMap data-icon="inline-start" aria-hidden />
                          Ver lote
                        </Button>
                      )}
                      <LotActions lot={lot} onEditTags={onEditTags} onSplitLot={onSplitLot} />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}

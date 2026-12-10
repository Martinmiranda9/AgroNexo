'use client';

import Link from 'next/link';
import { MdOutlinePostAdd, MdOutlineEdit } from 'react-icons/md';
import type {
  CampaignPlan,
  CampaignPlanEntry,
  CampaignPlanLot,
} from '@/core/models/campaign-plan.model';
import { Badge } from '@/ui/components/Badge';
import { Button } from '@/ui/components/Button';
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from '@/ui/components/Item';
import { Progress } from '@/ui/components/Progress';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/ui/components/Table';
import { cropLabel, formatFullDate, numberLabel, percentLabel } from '../../lib/dashboard-view';
import { planRows, seedingRateLabel } from '../../lib/plan-view';

interface PlanTableProps {
  plan: CampaignPlan;
  /** Sin él, quien mira no edita el plan. */
  onEdit?: (lot: CampaignPlanLot, entry: CampaignPlanEntry) => void;
  /** Planificar un lote que todavía no tiene cultivo. */
  onPlanLot?: (lot: CampaignPlanLot) => void;
  /** Link a una orden de siembra prellenada con ese cultivo; sin él, quien mira no crea órdenes. */
  orderHref?: (entry: CampaignPlanEntry) => string;
}

const dateLabel = (iso: string | null) => (iso ? formatFullDate(iso) : '—');

function SownProgress({ lotName, entry }: { lotName: string; entry: CampaignPlanEntry }) {
  return (
    <div className="flex min-w-32 flex-col gap-1">
      <Progress
        size="thin"
        value={Math.round(entry.progress * 100)}
        aria-label={`Sembrado de ${cropLabel(entry.crop).toLowerCase()} en ${lotName}`}
      />
      <span className="text-caption text-muted-foreground tabular-nums">
        {numberLabel(entry.sownHectares)} de {numberLabel(entry.plannedHectares)} ha ·{' '}
        {percentLabel(entry.progress)}
      </span>
    </div>
  );
}

function CropName({ entry }: { entry: CampaignPlanEntry }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      {cropLabel(entry.crop)}
      {entry.sequence === 'Second' && <Badge variant="secondary">2da</Badge>}
    </span>
  );
}

/**
 * Plan por lote: una fila por cultivo (el doble cultivo ocupa dos), con lo planificado y lo sembrado según las
 * siembras. En celular, una lista con lo mismo.
 */
export default function PlanTable({ plan, onEdit, onPlanLot, orderHref }: PlanTableProps) {
  const rows = planRows(plan);

  /** Orden de siembra desde el plan, mientras el cultivo no esté sembrado del todo. */
  const orderLink = (lot: CampaignPlanLot, entry: CampaignPlanEntry, size: 'icon-sm' | 'icon') =>
    orderHref &&
    entry.progress < 1 && (
      <Button
        variant="ghost"
        size={size}
        aria-label={`Crear orden de siembra de ${cropLabel(entry.crop).toLowerCase()} en ${lot.lotName}`}
        render={<Link href={orderHref(entry)} />}
      >
        <MdOutlinePostAdd aria-hidden />
      </Button>
    );

  return (
    <>
      <div className="border-border hidden overflow-x-auto rounded-lg border md:block">
        <Table density="compact">
          <TableHeader className="bg-surface-sunken">
            <TableRow className="hover:bg-transparent">
              <TableHead className="pl-4">Lote</TableHead>
              <TableHead>Cultivo</TableHead>
              <TableHead>Variedad</TableHead>
              <TableHead>Densidad</TableHead>
              <TableHead className="text-right">Ha planificadas</TableHead>
              <TableHead>Siembra planificada</TableHead>
              <TableHead>Siembra real</TableHead>
              <TableHead>Sembrado</TableHead>
              <TableHead className="w-20">
                <span className="sr-only">Acciones</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map(({ lot, entry }) => (
              <TableRow key={entry?.id ?? lot.lotId}>
                <TableCell className="pl-4">
                  <span className="text-foreground font-semibold">{lot.lotName}</span>{' '}
                  <span className="text-muted-foreground tabular-nums">
                    · {numberLabel(lot.lotHectares)} ha
                  </span>
                </TableCell>
                {entry ? (
                  <>
                    <TableCell>
                      <CropName entry={entry} />
                    </TableCell>
                    <TableCell>{entry.variety ?? '—'}</TableCell>
                    <TableCell className="tabular-nums">{seedingRateLabel(entry)}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      <span className="inline-flex items-center gap-1.5">
                        {entry.exceedsLotHectares && (
                          <Badge variant="warning">Más que el lote</Badge>
                        )}
                        {numberLabel(entry.plannedHectares)} ha
                      </span>
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {dateLabel(entry.plannedSowingDate)}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {dateLabel(entry.actualSowingDate)}
                    </TableCell>
                    <TableCell>
                      <SownProgress lotName={lot.lotName} entry={entry} />
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {orderLink(lot, entry, 'icon-sm')}
                      {onEdit && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Editar ${cropLabel(entry.crop).toLowerCase()} en ${lot.lotName}`}
                          onClick={() => onEdit(lot, entry)}
                        >
                          <MdOutlineEdit aria-hidden />
                        </Button>
                      )}
                    </TableCell>
                  </>
                ) : (
                  <>
                    <TableCell colSpan={6} className="text-muted-foreground">
                      Sin cultivo planificado
                    </TableCell>
                    <TableCell colSpan={2}>
                      {onPlanLot && (
                        <Button
                          type="button"
                          variant="link"
                          size="sm"
                          aria-label={`Planificar ${lot.lotName}`}
                          onClick={() => onPlanLot(lot)}
                        >
                          Planificar
                        </Button>
                      )}
                    </TableCell>
                  </>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <ItemGroup className="md:hidden">
        {rows.map(({ lot, entry }) => (
          <Item key={entry?.id ?? lot.lotId} variant="outline">
            <ItemContent>
              <ItemTitle>
                {lot.lotName}
                <span className="text-muted-foreground font-normal">
                  · {entry ? cropLabel(entry.crop) : `${numberLabel(lot.lotHectares)} ha`}
                </span>
                {entry?.sequence === 'Second' && <Badge variant="secondary">2da</Badge>}
              </ItemTitle>
              {entry ? (
                <>
                  <ItemDescription>
                    {[
                      entry.variety,
                      seedingRateLabel(entry) === '—' ? null : seedingRateLabel(entry),
                    ]
                      .filter(Boolean)
                      .join(' · ') || 'Sin variedad ni densidad'}
                  </ItemDescription>
                  <SownProgress lotName={lot.lotName} entry={entry} />
                  <ItemDescription className="tabular-nums">
                    Plan {dateLabel(entry.plannedSowingDate)} · Real{' '}
                    {dateLabel(entry.actualSowingDate)}
                  </ItemDescription>
                </>
              ) : (
                <ItemDescription>Sin cultivo planificado</ItemDescription>
              )}
            </ItemContent>
            <ItemActions>
              {entry && orderLink(lot, entry, 'icon')}
              {entry && onEdit && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Editar ${cropLabel(entry.crop).toLowerCase()} en ${lot.lotName}`}
                  onClick={() => onEdit(lot, entry)}
                >
                  <MdOutlineEdit aria-hidden />
                </Button>
              )}
              {!entry && onPlanLot && (
                <Button type="button" variant="outline" size="sm" onClick={() => onPlanLot(lot)}>
                  Planificar
                </Button>
              )}
            </ItemActions>
          </Item>
        ))}
      </ItemGroup>
    </>
  );
}

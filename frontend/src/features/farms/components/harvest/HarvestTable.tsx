'use client';

import type { HarvestEntry } from '@/core/models/harvest.model';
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/ui/components/Table';
import { cropLabel, formatDay, numberLabel } from '../../lib/dashboard-view';
import {
  harvestCropLabel,
  harvestSourceLabel,
  isHarvested,
  kgPerHaLabel,
  tonnesLabel,
  yieldDeviationTone,
} from '../../lib/harvest-view';
import { deviationLabel } from '../../lib/work-order-view';

interface HarvestTableProps {
  entries: HarvestEntry[];
  /** Sin él, quien mira no carga la cosecha. */
  onEdit?: (entry: HarvestEntry) => void;
}

function CropName({ entry }: { entry: HarvestEntry }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      {cropLabel(entry.crop)}
      {entry.sequence === 'Second' && <Badge variant="secondary">2da</Badge>}
    </span>
  );
}

function Deviation({ entry }: { entry: HarvestEntry }) {
  if (entry.yieldDeviation === null) return <span className="text-muted-foreground">—</span>;
  return (
    <Badge variant={yieldDeviationTone(entry.yieldDeviation)} className="tabular-nums">
      {deviationLabel(entry.yieldDeviation)}
    </Badge>
  );
}

const editLabel = (entry: HarvestEntry) =>
  `${isHarvested(entry) ? 'Corregir' : 'Cargar'} la cosecha de ${entry.lotName} · ${harvestCropLabel(entry)}`;

/**
 * Rinde por lote: una fila por cultivo del plan (el doble cultivo ocupa dos) con ha, producción, kg/ha contra el
 * esperado, humedad, fecha y de dónde sale el dato. En celular, una lista con lo mismo.
 */
export default function HarvestTable({ entries, onEdit }: HarvestTableProps) {
  return (
    <>
      <div className="border-border hidden overflow-x-auto rounded-lg border md:block">
        <Table density="compact">
          <TableHeader className="bg-surface-sunken">
            <TableRow className="hover:bg-transparent">
              <TableHead className="pl-4">Lote</TableHead>
              <TableHead>Cultivo</TableHead>
              <TableHead className="text-right">Ha cosechadas</TableHead>
              <TableHead className="text-right">Producción</TableHead>
              <TableHead className="text-right">Rinde</TableHead>
              <TableHead>Contra esperado</TableHead>
              <TableHead className="text-right">Humedad</TableHead>
              <TableHead>Fecha</TableHead>
              <TableHead>Origen</TableHead>
              {onEdit && (
                <TableHead className="w-24">
                  <span className="sr-only">Acciones</span>
                </TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {entries.map((entry) => {
              const harvested = isHarvested(entry);
              return (
                <TableRow key={entry.lotCropId}>
                  <TableCell className="pl-4">
                    <span className="text-foreground font-semibold">{entry.lotName}</span>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <CropName entry={entry} />
                      {entry.variety && (
                        <span className="text-caption text-muted-foreground">{entry.variety}</span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {entry.harvestedHectares !== null
                      ? `${numberLabel(entry.harvestedHectares)} ha`
                      : '—'}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {entry.totalYieldKg !== null ? tonnesLabel(entry.totalYieldKg) : '—'}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    <div className="flex flex-col items-end">
                      <span className="text-foreground font-semibold">
                        {entry.yieldKgPerHa !== null ? kgPerHaLabel(entry.yieldKgPerHa) : '—'}
                      </span>
                      {entry.expectedYieldKgPerHa !== null && (
                        <span className="text-caption text-muted-foreground">
                          esperado {kgPerHaLabel(entry.expectedYieldKgPerHa)}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Deviation entry={entry} />
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {entry.moisturePercent !== null
                      ? `${numberLabel(entry.moisturePercent)} %`
                      : '—'}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {entry.harvestedOn ? formatDay(entry.harvestedOn) : '—'}
                  </TableCell>
                  <TableCell>
                    {harvested ? (
                      <span className="text-muted-foreground">{harvestSourceLabel(entry)}</span>
                    ) : (
                      <Badge variant="secondary">Sin cosechar</Badge>
                    )}
                  </TableCell>
                  {onEdit && (
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        aria-label={editLabel(entry)}
                        onClick={() => onEdit(entry)}
                      >
                        {harvested ? 'Corregir' : 'Cargar'}
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <ItemGroup className="md:hidden">
        {entries.map((entry) => {
          const harvested = isHarvested(entry);
          return (
            <Item key={entry.lotCropId} variant="outline">
              <ItemContent>
                <ItemTitle>
                  {entry.lotName}
                  <span className="text-muted-foreground font-normal">
                    · {cropLabel(entry.crop)}
                  </span>
                  {entry.sequence === 'Second' && <Badge variant="secondary">2da</Badge>}
                  {harvested ? (
                    <Deviation entry={entry} />
                  ) : (
                    <Badge variant="secondary">Sin cosechar</Badge>
                  )}
                </ItemTitle>
                {harvested ? (
                  <>
                    <ItemDescription className="tabular-nums">
                      <span className="text-foreground font-semibold">
                        {entry.yieldKgPerHa !== null ? kgPerHaLabel(entry.yieldKgPerHa) : '—'}
                      </span>{' '}
                      · {tonnesLabel(entry.totalYieldKg ?? 0)} en{' '}
                      {numberLabel(entry.harvestedHectares ?? 0)} ha
                      {entry.moisturePercent !== null &&
                        ` · ${numberLabel(entry.moisturePercent)} %`}
                    </ItemDescription>
                    <ItemDescription>
                      {harvestSourceLabel(entry)}
                      {entry.harvestedOn && ` · ${formatDay(entry.harvestedOn)}`}
                    </ItemDescription>
                  </>
                ) : (
                  <ItemDescription className="tabular-nums">
                    {entry.expectedYieldKgPerHa !== null
                      ? `Esperado ${kgPerHaLabel(entry.expectedYieldKgPerHa)} en ${numberLabel(entry.plannedHectares)} ha`
                      : `${numberLabel(entry.plannedHectares)} ha planificadas`}
                  </ItemDescription>
                )}
              </ItemContent>
              {onEdit && (
                <ItemActions>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    aria-label={editLabel(entry)}
                    onClick={() => onEdit(entry)}
                  >
                    {harvested ? 'Corregir' : 'Cargar'}
                  </Button>
                </ItemActions>
              )}
            </Item>
          );
        })}
      </ItemGroup>
    </>
  );
}

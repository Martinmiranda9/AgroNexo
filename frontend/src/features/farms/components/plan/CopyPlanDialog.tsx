'use client';

import { useEffect, useState } from 'react';
import { MdErrorOutline, MdOutlineContentCopy } from 'react-icons/md';
import {
  addCampaignPlanEntriesAction,
  getCampaignPlanSuggestionAction,
} from '@/core/actions/campaign-plan.action';
import type { CampaignPlanSuggestion } from '@/core/models/campaign-plan.model';
import type { CropType } from '@/core/models/farm-dashboard.model';
import { Alert, AlertDescription } from '@/ui/components/Alert';
import { Badge } from '@/ui/components/Badge';
import { Button } from '@/ui/components/Button';
import { Checkbox } from '@/ui/components/Checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/ui/components/Dialog';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/ui/components/Empty';
import { NativeSelect, NativeSelectOption } from '@/ui/components/NativeSelect';
import { Skeleton } from '@/ui/components/Skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/ui/components/Table';
import { CROP_OPTIONS, cropLabel, formatFullDate, numberLabel } from '../../lib/dashboard-view';
import { entryCountLabel } from '../../lib/plan-view';
import { failureCopy } from '../dashboard/FormDrawer';

type Load =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ok'; suggestion: CampaignPlanSuggestion };

interface CopyPlanDialogProps {
  open: boolean;
  farmId: string;
  campaignId: string;
  campaignName: string;
  /** Nombre de la campaña anterior, para el título mientras carga ("2025/26"). */
  sourceName: string;
  onClose: () => void;
  onCopied: (message: string) => void;
}

/**
 * "Usar la campaña anterior como base": los cultivos de cada lote con la rotación sugerida (soja ↔ maíz), para revisar
 * fila por fila (incluirla o no y cambiar el cultivo) antes de cargarlos todos juntos.
 */
export default function CopyPlanDialog({
  open,
  farmId,
  campaignId,
  campaignName,
  sourceName,
  onClose,
  onCopied,
}: CopyPlanDialogProps) {
  const [load, setLoad] = useState<Load>({ status: 'loading' });
  const [excluded, setExcluded] = useState<Set<number>>(new Set());
  const [crops, setCrops] = useState<Record<number, CropType>>({});
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoad({ status: 'loading' });
    setExcluded(new Set());
    setCrops({});
    setFailure(null);
    void getCampaignPlanSuggestionAction(farmId, campaignId).then((result) => {
      if (cancelled) return;
      setLoad(
        result.status === 'ok'
          ? { status: 'ok', suggestion: result.suggestion }
          : { status: 'error', message: 'No pudimos traer la campaña anterior. Probá de nuevo.' }
      );
    });
    return () => {
      cancelled = true;
    };
  }, [open, farmId, campaignId]);

  const entries = load.status === 'ok' ? load.suggestion.entries : [];
  const chosen = entries
    .map((entry, index) => ({ entry, index, crop: crops[index] ?? entry.crop }))
    .filter(({ index }) => !excluded.has(index));
  const chosenHectares = chosen.reduce((sum, { entry }) => sum + entry.plannedHectares, 0);
  const allChosen = entries.length > 0 && chosen.length === entries.length;
  const title = `Usar ${load.status === 'ok' ? (load.suggestion.sourceCampaignName ?? sourceName) : sourceName} como base`;

  const toggle = (index: number, include: boolean) =>
    setExcluded((current) => {
      const next = new Set(current);
      if (include) next.delete(index);
      else next.add(index);
      return next;
    });

  const confirm = async () => {
    setPending(true);
    setFailure(null);
    const outcome = await addCampaignPlanEntriesAction(
      farmId,
      campaignId,
      chosen.map(({ entry, crop }) => {
        // Si se cambió el cultivo a mano, la variedad, la densidad y el rinde esperado del original ya no sirven.
        const changed = crop !== entry.crop;
        return {
          lotId: entry.lotId,
          crop,
          sequence: entry.sequence,
          variety: changed ? null : entry.variety,
          seedingRate: changed ? null : entry.seedingRate,
          seedingRateUnit: changed ? null : entry.seedingRateUnit,
          plannedHectares: entry.plannedHectares,
          plannedSowingDate: entry.plannedSowingDate,
          expectedHarvestDate: entry.expectedHarvestDate,
          expectedYieldKgPerHa: changed ? null : entry.expectedYieldKgPerHa,
        };
      })
    );
    setPending(false);
    if (outcome.status === 'ok') {
      onCopied(`Cargaste ${entryCountLabel(outcome.data.length)} en la campaña ${campaignName}`);
    } else {
      setFailure(failureCopy(outcome));
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !pending && !next && onClose()}>
      <DialogContent size="xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            Sugerimos rotar soja y maíz. Revisá cada lote antes de cargarlo.
          </DialogDescription>
        </DialogHeader>

        {load.status === 'loading' && (
          <div
            role="status"
            aria-label="Cargando la campaña anterior"
            className="flex flex-col gap-2"
          >
            {[0, 1, 2, 3].map((row) => (
              <Skeleton key={row} className="h-10 w-full" />
            ))}
          </div>
        )}

        {load.status === 'error' && (
          <Alert variant="destructive" role="alert">
            <MdErrorOutline aria-hidden />
            <AlertDescription>{load.message}</AlertDescription>
          </Alert>
        )}

        {load.status === 'ok' && entries.length === 0 && (
          <Empty className="border-border rounded-lg border border-dashed">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <MdOutlineContentCopy aria-hidden />
              </EmptyMedia>
              <EmptyTitle>Nada para copiar</EmptyTitle>
              <EmptyDescription>
                {load.suggestion.sourceCampaignId
                  ? `Los lotes de ${load.suggestion.sourceCampaignName} ya están cargados en esta campaña o no tenían cultivo.`
                  : 'Esta es la primera campaña del campo.'}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}

        {load.status === 'ok' && entries.length > 0 && (
          <div className="border-border overflow-x-auto rounded-lg border">
            <Table density="compact">
              <TableHeader className="bg-surface-sunken">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-10 pl-4">
                    <Checkbox
                      checked={allChosen}
                      indeterminate={chosen.length > 0 && !allChosen}
                      onCheckedChange={(checked) =>
                        setExcluded(checked ? new Set() : new Set(entries.map((_, index) => index)))
                      }
                      aria-label="Cargar todos"
                    />
                  </TableHead>
                  <TableHead>Lote</TableHead>
                  <TableHead>En {load.suggestion.sourceCampaignName}</TableHead>
                  <TableHead>Para {campaignName}</TableHead>
                  <TableHead>Variedad</TableHead>
                  <TableHead className="text-right">Ha</TableHead>
                  <TableHead>Siembra planificada</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {entries.map((entry, index) => {
                  const included = !excluded.has(index);
                  const crop = crops[index] ?? entry.crop;
                  const rowName = `${entry.lotName} ${entry.sequence === 'Second' ? 'de segunda' : 'de primera'}`;
                  return (
                    <TableRow
                      key={`${entry.lotId}-${entry.sequence}`}
                      data-state={included ? 'selected' : undefined}
                    >
                      <TableCell className="pl-4">
                        <Checkbox
                          checked={included}
                          onCheckedChange={(checked) => toggle(index, checked)}
                          aria-label={`Cargar ${rowName}`}
                        />
                      </TableCell>
                      <TableCell>
                        <span className="text-foreground font-semibold">{entry.lotName}</span>{' '}
                        <span className="text-muted-foreground">
                          · {entry.sequence === 'Second' ? '2da' : '1ra'}
                        </span>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {cropLabel(entry.sourceCrop)}
                      </TableCell>
                      <TableCell>
                        <span className="flex items-center gap-1.5">
                          <NativeSelect
                            size="sm"
                            value={crop}
                            disabled={!included}
                            aria-label={`Cultivo de ${rowName}`}
                            onChange={(event) =>
                              setCrops((current) => ({
                                ...current,
                                [index]: event.target.value as CropType,
                              }))
                            }
                          >
                            {CROP_OPTIONS.map((option) => (
                              <NativeSelectOption key={option} value={option}>
                                {cropLabel(option)}
                              </NativeSelectOption>
                            ))}
                          </NativeSelect>
                          {crop !== entry.sourceCrop && <Badge variant="secondary">Rotado</Badge>}
                        </span>
                      </TableCell>
                      <TableCell
                        className={
                          crop === entry.crop && entry.variety ? undefined : 'text-muted-foreground'
                        }
                      >
                        {crop === entry.crop && entry.variety ? entry.variety : 'Para completar'}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {numberLabel(entry.plannedHectares)}
                      </TableCell>
                      <TableCell className="tabular-nums">
                        {entry.plannedSowingDate ? formatFullDate(entry.plannedSowingDate) : '—'}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}

        {failure && (
          <Alert variant="destructive" role="alert">
            <MdErrorOutline aria-hidden />
            <AlertDescription>{failure}</AlertDescription>
          </Alert>
        )}

        <DialogFooter className="sm:items-center">
          {load.status === 'ok' && entries.length > 0 && (
            <p role="status" className="text-body-sm text-muted-foreground tabular-nums sm:mr-auto">
              {chosen.length === 0
                ? 'Elegí al menos un cultivo.'
                : `${entryCountLabel(chosen.length)} · ${numberLabel(chosenHectares)} ha`}
            </p>
          )}
          <Button type="button" variant="outline" size="lg" onClick={onClose} disabled={pending}>
            Cancelar
          </Button>
          {load.status === 'ok' && entries.length > 0 && (
            <Button
              type="button"
              size="lg"
              onClick={() => void confirm()}
              disabled={chosen.length === 0}
              loading={pending}
              loadingText="Cargando…"
            >
              Cargar {entryCountLabel(chosen.length)}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

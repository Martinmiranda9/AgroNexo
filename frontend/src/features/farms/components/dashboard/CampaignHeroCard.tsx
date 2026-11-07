'use client';

import { MdAdd, MdOutlineCalendarMonth } from 'react-icons/md';
import type { FarmDashboard } from '@/core/models/farm-dashboard.model';
import { Badge } from '@/ui/components/Badge';
import { Button } from '@/ui/components/Button';
import { Card } from '@/ui/components/Card';
import { MeterBar } from '@/ui/components/MeterBar';
import { cropLabel, formatFullDate, numberLabel, percentLabel } from '../../lib/dashboard-view';
import { useFarmWorkspace } from '../workspace/FarmWorkspaceFrame';

interface CampaignHeroCardProps {
  dashboard: FarmDashboard;
}

/**
 * Card destacada del Resumen (la "12 at risk" de la referencia Careflow, en pine): la campaña elegida (se cambia en el
 * selector del marco, junto a las solapas), lo sembrado sobre lo planificado y, abajo, cuánto pasó de la campaña y la
 * próxima cosecha.
 */
export default function CampaignHeroCard({ dashboard }: CampaignHeroCardProps) {
  const { openNewCampaign } = useFarmWorkspace();
  const { campaigns, selectedCampaignId, timeline, laborProgress, cropSurfaces } = dashboard;
  const selected = campaigns.find((c) => c.id === selectedCampaignId) ?? null;

  if (!selected) {
    return (
      <Card tone="brand" className="flex min-h-48 flex-col gap-3 p-5">
        <Badge variant="inverse">
          <MdOutlineCalendarMonth aria-hidden />
          Sin campaña
        </Badge>
        <div className="max-w-md">
          <p className="text-heading-sm tracking-heading font-semibold">
            Todavía no hay una campaña para seguir el avance
          </p>
          <p className="text-body-sm text-sage-50/80 mt-1">
            Creá la campaña para ver la siembra, las labores y la próxima cosecha.
          </p>
        </div>
        {openNewCampaign && (
          <div className="mt-auto">
            <Button type="button" variant="inverse" size="sm" onClick={openNewCampaign}>
              <MdAdd data-icon="inline-start" aria-hidden />
              Crear campaña
            </Button>
          </div>
        )}
      </Card>
    );
  }

  const sowing = laborProgress.find((labor) => labor.type === 'Sowing') ?? null;
  const plannedLabel = cropSurfaces.length > 0 ? 'con cultivo' : 'en lotes';
  const startsOn = timeline?.startsOn ?? selected.startsOn;
  const endsOn = timeline?.endsOn ?? selected.endsOn;

  return (
    <Card tone="brand" className="flex min-h-48 flex-col justify-between gap-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Badge variant="inverse" className="tabular-nums">
          <MdOutlineCalendarMonth aria-hidden />
          Campaña {selected.name}
        </Badge>
        <span className="text-caption text-sage-50/70 tabular-nums">
          {formatFullDate(startsOn)} – {formatFullDate(endsOn)}
        </span>
      </div>

      <div>
        <p className="text-caption text-sage-50/70 font-medium">Sembrado</p>
        {sowing && sowing.hectaresPlanned > 0 ? (
          <p className="mt-0.5 flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <span className="text-display tabular-nums">
              {numberLabel(sowing.hectaresWorked)} ha
            </span>
            <span className="text-body-sm text-sage-50/80">
              de <span className="tabular-nums">{numberLabel(sowing.hectaresPlanned)}</span> ha{' '}
              {plannedLabel}
            </span>
            <Badge variant="inverse" className="tabular-nums">
              {percentLabel(sowing.progress)}
            </Badge>
          </p>
        ) : (
          <p className="text-body-sm text-sage-50/80 mt-1">
            Cargá cultivos en los lotes para seguir la siembra.
          </p>
        )}
      </div>

      {timeline && (
        <div className="flex max-w-sm flex-col gap-1.5">
          <MeterBar
            inverse
            size="sm"
            max={1}
            segments={[{ value: timeline.progress, tone: 'field-400' }]}
            aria-label={`Campaña ${timeline.name}: ${percentLabel(timeline.progress)} transcurrido`}
          />
          <p className="text-caption text-sage-50/70 flex flex-wrap justify-between gap-x-3">
            <span>
              <span className="text-sage-50 font-semibold tabular-nums">
                {percentLabel(timeline.progress)}
              </span>{' '}
              de la campaña
            </span>
            {timeline.nextHarvest ? (
              <span>
                Cosecha de {timeline.nextHarvest.lotName} (
                {cropLabel(timeline.nextHarvest.crop).toLowerCase()}) en{' '}
                <span className="text-sage-50 font-semibold tabular-nums">
                  {timeline.nextHarvest.daysLeft}
                </span>{' '}
                días
              </span>
            ) : (
              <span>Sin cosechas cargadas</span>
            )}
          </p>
        </div>
      )}
    </Card>
  );
}

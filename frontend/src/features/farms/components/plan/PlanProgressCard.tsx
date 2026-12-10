import type { CampaignPlan, CampaignPlanProgress } from '@/core/models/campaign-plan.model';
import { Badge } from '@/ui/components/Badge';
import { Card } from '@/ui/components/Card';
import { MeterBar } from '@/ui/components/MeterBar';
import { Progress, ProgressLabel, ProgressValue } from '@/ui/components/Progress';
import { cropLabel, numberLabel, percentLabel } from '../../lib/dashboard-view';
import { lotCountLabel } from '../../lib/plan-view';

interface PlanProgressCardProps {
  plan: CampaignPlan;
  progress: CampaignPlanProgress;
}

/**
 * Planificado contra sembrado de la campaña: el total y una barra por cultivo. Lo sembrado sale de las actividades de
 * Siembra en proceso o finalizadas, como el avance de labores del Resumen.
 */
export default function PlanProgressCard({ plan, progress }: PlanProgressCardProps) {
  const lotsOf = (crop: string) => plan.cropTotals.find((t) => t.crop === crop)?.lotCount ?? 0;

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,2.1fr)]">
      {/* El dato clave de la solapa, en la card pine (como la de la campaña en el Resumen). */}
      <Card tone="brand" className="flex min-h-40 flex-col justify-between gap-4 p-5">
        <section aria-labelledby="plan-progress-title">
          <h2 id="plan-progress-title" className="text-caption text-sage-50/70 font-medium">
            Sembrado de la campaña
          </h2>
          <p className="mt-0.5 flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <span className="text-display tabular-nums">
              {numberLabel(progress.sownHectares)} ha
            </span>
            <span className="text-body-sm text-sage-50/80 tabular-nums">
              de {numberLabel(progress.plannedHectares)} ha
            </span>
            <Badge variant="inverse" className="tabular-nums">
              {percentLabel(progress.progress)}
            </Badge>
          </p>
        </section>
        <div className="flex flex-col gap-1.5">
          <MeterBar
            inverse
            size="sm"
            max={1}
            segments={[{ value: progress.progress, tone: 'field-400' }]}
            aria-label="Sembrado de la campaña"
          />
          <p className="text-caption text-sage-50/70">
            Según las siembras en proceso o finalizadas
          </p>
        </div>
      </Card>

      <Card className="flex min-w-0 flex-col gap-4 p-5">
        <h2 className="text-body text-foreground font-semibold">Sembrado por cultivo</h2>
        <ul
          aria-label="Sembrado por cultivo"
          className="grid grid-cols-[repeat(auto-fit,minmax(14rem,1fr))] gap-x-6 gap-y-4"
        >
          {progress.crops.map((crop) => (
            <li key={crop.crop}>
              <Progress value={Math.round(crop.progress * 100)} size="thin">
                <ProgressLabel>
                  {cropLabel(crop.crop)}{' '}
                  <span className="text-muted-foreground font-normal">
                    · {lotCountLabel(lotsOf(crop.crop))}
                  </span>
                </ProgressLabel>
                <ProgressValue>
                  {() =>
                    `${numberLabel(crop.sownHectares)} de ${numberLabel(crop.plannedHectares)} ha · ${percentLabel(crop.progress)}`
                  }
                </ProgressValue>
              </Progress>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

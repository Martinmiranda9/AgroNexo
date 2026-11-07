import type { CampaignPlan, CampaignPlanProgress } from '@/core/models/campaign-plan.model';
import { Card } from '@/ui/components/Card';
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
    <Card className="grid gap-x-8 gap-y-5 p-4 sm:p-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,3fr)]">
      <section aria-labelledby="plan-progress-title" className="flex flex-col gap-2">
        <h2 id="plan-progress-title" className="text-body-sm text-muted-foreground font-medium">
          Sembrado de la campaña
        </h2>
        <p className="text-foreground text-heading-lg font-semibold tracking-tight tabular-nums">
          {numberLabel(progress.sownHectares)}{' '}
          <span className="text-muted-foreground text-body font-medium">
            de {numberLabel(progress.plannedHectares)} ha
          </span>
        </p>
        <Progress value={Math.round(progress.progress * 100)} aria-label="Sembrado de la campaña" />
        <p className="text-caption text-muted-foreground tabular-nums">
          {percentLabel(progress.progress)} · según las siembras en proceso o finalizadas
        </p>
      </section>

      <ul
        aria-label="Sembrado por cultivo"
        className="grid gap-x-6 gap-y-4 sm:grid-cols-2 xl:grid-cols-4"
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
  );
}

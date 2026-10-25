import type { LaborProgress } from '@/core/models/farm-dashboard.model';
import { Card } from '@/ui/components/Card';
import { MeterBar, MeterSwatch } from '@/ui/components/MeterBar';
import { ACTIVITY_TYPE_LABEL, numberLabel } from '../../lib/dashboard-view';

interface LaborProgressCardProps {
  laborProgress: LaborProgress[];
  /** "con cultivo" o "en lotes": sobre qué superficie se planifican las labores. */
  plannedLabel: string;
}

/**
 * Avance de labores de la campaña: por labor, las hectáreas hechas en pine y las pendientes rayadas en verde campo
 * (lo mismo que mostraba el gráfico de barras apiladas, en filas para que entre sin scroll).
 */
export default function LaborProgressCard({ laborProgress, plannedLabel }: LaborProgressCardProps) {
  const labors = laborProgress.filter(
    (labor) => labor.hectaresPlanned > 0 || labor.hectaresWorked > 0
  );
  const planned = labors[0]?.hectaresPlanned ?? 0;

  return (
    <Card className="flex min-w-0 flex-col gap-3 p-4">
      <div>
        <h2 className="text-body text-foreground font-semibold">Avance de labores</h2>
        <div className="text-caption text-muted-foreground mt-0.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <p className="tabular-nums">
            {planned > 0
              ? `Sobre ${numberLabel(planned)} ha ${plannedLabel}`
              : 'Hectáreas hechas y pendientes de cada labor'}
          </p>
          {labors.length > 0 && (
            <ul className="flex items-center gap-3">
              <li className="flex items-center gap-1.5">
                <MeterSwatch tone="pine" className="size-2" />
                Hecho
              </li>
              <li className="flex items-center gap-1.5">
                <MeterSwatch tone="pending" className="size-2" />
                Pendiente
              </li>
            </ul>
          )}
        </div>
      </div>

      {labors.length === 0 ? (
        <p className="text-body-sm text-muted-foreground">
          Cargá cultivos en los lotes para ver cuánto falta de cada labor.
        </p>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {labors.map((labor) => {
            const pending = Math.max(0, labor.hectaresPlanned - labor.hectaresWorked);
            const label = ACTIVITY_TYPE_LABEL[labor.type];
            return (
              <li key={labor.type}>
                <div className="text-body-sm mb-1 flex justify-between gap-2">
                  <span className="text-foreground font-medium">{label}</span>
                  <span className="text-muted-foreground tabular-nums">
                    <span className="text-foreground font-semibold">
                      {numberLabel(labor.hectaresWorked)}
                    </span>{' '}
                    / {numberLabel(labor.hectaresPlanned)} ha
                  </span>
                </div>
                <MeterBar
                  max={labor.hectaresPlanned || labor.hectaresWorked}
                  segments={[
                    { value: labor.hectaresWorked, tone: 'pine' },
                    { value: pending, tone: 'pending' },
                  ]}
                  aria-label={`${label}: ${numberLabel(labor.hectaresWorked)} ha hechas y ${numberLabel(pending)} ha pendientes`}
                />
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

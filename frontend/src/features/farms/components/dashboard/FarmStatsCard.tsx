import {
  MdOutlineGroups,
  MdOutlineLandscape,
  MdOutlineSpa,
  MdOutlineTaskAlt,
} from 'react-icons/md';
import type { FarmDashboard } from '@/core/models/farm-dashboard.model';
import { Badge } from '@/ui/components/Badge';
import { Card } from '@/ui/components/Card';
import { StatCard } from '@/ui/components/StatCard';
import { cropLabel, numberLabel } from '../../lib/dashboard-view';

/**
 * Las cuatro cifras del campo en una card con casillas (las dos cards chicas de la referencia Careflow, en una grilla
 * de 2 × 2): superficie, cultivos, actividades en curso y equipo, con su dato de apoyo real debajo.
 */
export default function FarmStatsCard({ dashboard }: { dashboard: FarmDashboard }) {
  const { kpis, cropSurfaces, weeklySummary } = dashboard;
  const unassigned = Math.max(0, kpis.totalHectares - kpis.lotHectares);
  const topCrop = [...cropSurfaces].sort((a, b) => b.hectares - a.hectares)[0] ?? null;
  const { activitiesCreated, activitiesCompleted, newMembers } = weeklySummary;

  return (
    <Card className="grid min-w-0 grid-cols-2 gap-2 p-2">
      <StatCard
        tone="tile"
        density="compact"
        className="p-3"
        label={
          <>
            <span className="sm:hidden">Superficie</span>
            <span className="max-sm:hidden">Superficie del campo</span>
          </>
        }
        value={numberLabel(kpis.totalHectares)}
        unit="ha"
        icon={<MdOutlineLandscape aria-hidden />}
        description={
          kpis.lotCount > 0 ? (
            <>
              <Badge variant="success" className="tabular-nums">
                {numberLabel(kpis.lotHectares)} ha en lotes
              </Badge>
              {unassigned > 0 && (
                <span className="truncate tabular-nums max-sm:hidden">
                  {numberLabel(unassigned)} sin asignar
                </span>
              )}
            </>
          ) : (
            'Todavía sin lotes'
          )
        }
      />
      <StatCard
        tone="tile"
        density="compact"
        className="p-3"
        label="Cultivos"
        value={kpis.cropCount}
        icon={<MdOutlineSpa aria-hidden />}
        description={
          topCrop ? (
            <>
              <Badge variant="success" className="tabular-nums">
                {numberLabel(topCrop.hectares)} ha
              </Badge>
              <span className="truncate">
                {cropLabel(topCrop.crop)}
                <span className="max-sm:hidden">, el de más superficie</span>
              </span>
            </>
          ) : (
            'Sin cultivos en la campaña'
          )
        }
      />
      <StatCard
        tone="tile"
        density="compact"
        className="p-3"
        label="En curso"
        value={kpis.openActivities}
        icon={<MdOutlineTaskAlt aria-hidden />}
        description={
          <>
            <Badge
              variant={activitiesCreated > 0 ? 'success' : 'secondary'}
              className="tabular-nums"
            >
              +{activitiesCreated}
            </Badge>
            <span className="truncate">
              esta semana
              <span className="max-sm:hidden">
                {' '}
                · {activitiesCompleted} {activitiesCompleted === 1 ? 'finalizada' : 'finalizadas'}
              </span>
            </span>
          </>
        }
      />
      <StatCard
        tone="tile"
        density="compact"
        className="p-3"
        label="Equipo"
        value={kpis.teamSize}
        unit={kpis.teamSize === 1 ? 'profesional' : 'profesionales'}
        icon={<MdOutlineGroups aria-hidden />}
        description={
          kpis.teamSize > 0 ? (
            <>
              <Badge variant="secondary" className="tabular-nums">
                {kpis.teamRoleCount === 1 ? '1 rol' : `${kpis.teamRoleCount} roles`}
              </Badge>
              {newMembers > 0 && (
                <span className="truncate max-sm:hidden">
                  {newMembers === 1 ? '1 nuevo' : `${newMembers} nuevos`} esta semana
                </span>
              )}
            </>
          ) : (
            'Sin profesionales'
          )
        }
      />
    </Card>
  );
}

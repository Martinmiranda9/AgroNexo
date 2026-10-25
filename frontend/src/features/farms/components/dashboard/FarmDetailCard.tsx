'use client';

import { useState, type ReactNode } from 'react';
import { Badge } from '@/ui/components/Badge';
import { Card } from '@/ui/components/Card';
import { TabsSubtle, TabsSubtleItem, TabsSubtlePanel } from '@/ui/components/TabsSubtle';

export type FarmDetailTab = 'activity' | 'lots' | 'team';

interface FarmDetailCardProps {
  activityCount: number;
  lotCount: number;
  /** Productor y profesionales. */
  peopleCount: number;
  activity: ReactNode;
  lots: ReactNode;
  team: ReactNode;
}

const ID_PREFIX = 'farm-detail';

/**
 * Card grande del tablero con el detalle del campo en pestañas (Cashmere `tabs-subtle`): la actividad reciente, los
 * lotes y el equipo. Así el tablero muestra todo sin scroll: cada pestaña ocupa el mismo lugar.
 */
export default function FarmDetailCard({
  activityCount,
  lotCount,
  peopleCount,
  activity,
  lots,
  team,
}: FarmDetailCardProps) {
  const [tab, setTab] = useState<FarmDetailTab>('activity');

  return (
    <Card className="flex min-w-0 flex-col gap-3 p-4">
      <div className="border-border flex flex-wrap items-end justify-between gap-x-3 border-b">
        <TabsSubtle
          idPrefix={ID_PREFIX}
          value={tab}
          onValueChange={(value) => setTab(value as FarmDetailTab)}
          aria-label="Detalle del campo"
        >
          <TabsSubtleItem value="activity">
            <span className="sm:hidden">Actividad</span>
            <span className="max-sm:hidden">Actividad reciente</span>
          </TabsSubtleItem>
          <TabsSubtleItem value="lots">
            Lotes
            <Badge variant="secondary" className="tabular-nums">
              {lotCount}
            </Badge>
          </TabsSubtleItem>
          <TabsSubtleItem value="team">
            Equipo
            <Badge variant="secondary" className="tabular-nums">
              {peopleCount}
            </Badge>
          </TabsSubtleItem>
        </TabsSubtle>
        {tab === 'activity' && activityCount > 0 && (
          <span className="text-caption text-muted-foreground pb-3 max-sm:hidden">
            {activityCount === 1 ? 'La más reciente' : `Las ${activityCount} más recientes`}
          </span>
        )}
      </div>

      <TabsSubtlePanel idPrefix={ID_PREFIX} value="activity" activeValue={tab}>
        {activity}
      </TabsSubtlePanel>
      <TabsSubtlePanel idPrefix={ID_PREFIX} value="lots" activeValue={tab}>
        {lots}
      </TabsSubtlePanel>
      <TabsSubtlePanel idPrefix={ID_PREFIX} value="team" activeValue={tab}>
        {team}
      </TabsSubtlePanel>
    </Card>
  );
}

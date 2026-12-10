'use client';

import { useMemo, useState } from 'react';
import { MdChevronLeft, MdChevronRight, MdOutlineLock } from 'react-icons/md';
import type { FarmActivity, IsoDate } from '@/core/models/farm-dashboard.model';
import type { Workspace } from '@/core/models/farm.model';
import { cn } from '@/shared/utils/cn';
import { Badge, BadgeDot } from '@/ui/components/Badge';
import { Button } from '@/ui/components/Button';
import { IconButton } from '@/ui/components/IconButton';
import { Item, ItemContent, ItemDescription, ItemTitle } from '@/ui/components/Item';
import { Toggle } from '@/ui/components/Toggle';
import { ToggleGroup, ToggleGroupItem } from '@/ui/components/ToggleGroup';
import { ACTIVITY_STATUS_LABEL, todayIso } from '../../lib/dashboard-view';
import {
  addDays,
  addMonths,
  agendaDate,
  monthLabel,
  monthStart,
  weekRangeLabel,
  weekStart,
  weekdayLabel,
} from '../../lib/work-order-view';
import { STATUS_BADGE } from '../dashboard/ActivityTable';

type Period = 'week' | 'month';

/** Cuántas entran en la celda de un día en la vista de mes antes de "+N más". */
const MONTH_CELL_ITEMS = 3;

interface WorkOrdersAgendaProps {
  activities: FarmActivity[];
  workspace: Workspace;
  onOpen: (activity: FarmActivity) => void;
}

/**
 * Agenda del campo: órdenes y tareas por fecha planificada (o de vencimiento), de todos los profesionales, por semana o
 * por mes. Los profesionales filtran "Asignadas a mí".
 */
export default function WorkOrdersAgenda({ activities, workspace, onOpen }: WorkOrdersAgendaProps) {
  const today = todayIso();
  const [period, setPeriod] = useState<Period>('week');
  const [anchor, setAnchor] = useState<IsoDate>(today);
  const [mine, setMine] = useState(false);

  const byDay = useMemo(() => {
    const map = new Map<IsoDate, FarmActivity[]>();
    for (const activity of activities) {
      if (mine && activity.assignee?.memberId !== workspace.myMemberId) continue;
      const day = agendaDate(activity);
      map.set(day, [...(map.get(day) ?? []), activity]);
    }
    return map;
  }, [activities, mine, workspace.myMemberId]);

  const start = period === 'week' ? weekStart(anchor) : weekStart(monthStart(anchor));
  const dayCount =
    period === 'week'
      ? 7
      : Math.ceil(
          (Date.parse(`${addMonths(anchor, 1)}T12:00:00Z`) - Date.parse(`${start}T12:00:00Z`)) /
            86_400_000 /
            7
        ) * 7;
  const days = Array.from({ length: dayCount }, (_, index) => addDays(start, index));
  const month = anchor.slice(0, 7);

  const move = (step: number) =>
    setAnchor((current) =>
      period === 'week' ? addDays(current, step * 7) : addMonths(current, step)
    );

  const card = (activity: FarmActivity, compact: boolean) => (
    <Item
      key={activity.id}
      size="xs"
      interactive
      render={<button type="button" onClick={() => onOpen(activity)} />}
      className="text-left"
    >
      <ItemContent className="min-w-0 gap-1">
        {!compact && (
          <ItemDescription className="text-caption tracking-wide uppercase">
            {activity.type === 'Task' ? 'Tarea' : activity.isWorkOrder ? 'Orden' : 'Actividad'}
          </ItemDescription>
        )}
        <ItemTitle className={cn(compact && 'truncate')}>{activity.title}</ItemTitle>
        {!compact && (
          <>
            <ItemDescription>
              {[activity.lot?.name, activity.assignee?.name].filter(Boolean).join(' · ')}
            </ItemDescription>
            <span className="flex flex-wrap gap-1">
              <Badge variant={STATUS_BADGE[activity.status]}>
                <BadgeDot />
                {ACTIVITY_STATUS_LABEL[activity.status]}
              </Badge>
              {activity.visibility === 'Private' && (
                <Badge variant="outline">
                  <MdOutlineLock aria-hidden />
                  Privada
                </Badge>
              )}
            </span>
          </>
        )}
      </ItemContent>
    </Item>
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <IconButton
            variant="ghost"
            size="sm"
            shape="round"
            aria-label={period === 'week' ? 'Semana anterior' : 'Mes anterior'}
            onClick={() => move(-1)}
          >
            <MdChevronLeft aria-hidden />
          </IconButton>
          <h3
            className="text-body-sm text-foreground min-w-44 text-center font-semibold"
            aria-live="polite"
          >
            {period === 'week' ? weekRangeLabel(start) : monthLabel(anchor)}
          </h3>
          <IconButton
            variant="ghost"
            size="sm"
            shape="round"
            aria-label={period === 'week' ? 'Semana siguiente' : 'Mes siguiente'}
            onClick={() => move(1)}
          >
            <MdChevronRight aria-hidden />
          </IconButton>
          <Button type="button" variant="outline" size="sm" onClick={() => setAnchor(today)}>
            Hoy
          </Button>
        </div>
        <div className="flex items-center gap-2">
          {workspace.myMemberId && (
            <Toggle variant="outline" size="sm" pressed={mine} onPressedChange={setMine}>
              Asignadas a mí
            </Toggle>
          )}
          <ToggleGroup
            aria-label="Período de la agenda"
            variant="segmented"
            value={[period]}
            onValueChange={(next) => {
              if (next[0]) setPeriod(next[0] as Period);
            }}
          >
            <ToggleGroupItem value="week" size="sm">
              Semana
            </ToggleGroupItem>
            <ToggleGroupItem value="month" size="sm">
              Mes
            </ToggleGroupItem>
          </ToggleGroup>
        </div>
      </div>

      <div className="overflow-x-auto">
        <ol
          aria-label="Días de la agenda"
          className={cn(
            'grid min-w-[56rem] grid-cols-7 gap-2',
            period === 'week' && 'min-h-[28rem]'
          )}
        >
          {days.map((day) => {
            const items = byDay.get(day) ?? [];
            const outside = period === 'month' && day.slice(0, 7) !== month;
            const shown = period === 'month' ? items.slice(0, MONTH_CELL_ITEMS) : items;
            return (
              <li
                key={day}
                aria-label={`${weekdayLabel(day)} ${Number(day.slice(8))}${items.length ? `, ${items.length} para hacer` : ''}`}
                className={cn(
                  'border-border flex flex-col gap-2 rounded-lg border p-2',
                  day === today ? 'bg-field-50' : 'bg-surface-sunken',
                  outside && 'opacity-60'
                )}
              >
                <div className="flex items-baseline justify-between">
                  <span className="text-caption text-foreground font-semibold">
                    {weekdayLabel(day)}
                  </span>
                  <span className="text-caption text-muted-foreground tabular-nums">
                    {Number(day.slice(8))}
                  </span>
                </div>
                {shown.map((activity) => card(activity, period === 'month'))}
                {items.length > shown.length && (
                  <Button
                    type="button"
                    variant="link"
                    size="xs"
                    className="self-start p-0"
                    onClick={() => {
                      setAnchor(day);
                      setPeriod('week');
                    }}
                  >
                    +{items.length - shown.length} más
                  </Button>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

'use client';

import { Bar, BarChart, CartesianGrid, ReferenceLine, XAxis, YAxis } from 'recharts';
import { MdOutlineCalendarMonth } from 'react-icons/md';
import type { CampaignPlan } from '@/core/models/campaign-plan.model';
import type { Campaign, IsoDate } from '@/core/models/farm-dashboard.model';
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/ui/components/Chart';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/ui/components/Empty';
import { cropLabel, formatFullDate, todayIso } from '../../lib/dashboard-view';
import { planRows } from '../../lib/plan-view';

const DAY_MS = 86_400_000;
const WEEK = 7;
const ROW_HEIGHT = 44;

/** `2026-11-05` → días desde 1970, para ubicar las fechas en el eje sin corrimiento por zona horaria. */
const toDay = (iso: IsoDate) => {
  const [y, m, d] = iso.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / DAY_MS);
};

const fromDay = (day: number): IsoDate => new Date(day * DAY_MS).toISOString().slice(0, 10);

const MONTH = new Intl.DateTimeFormat('es-AR', { month: 'short', timeZone: 'UTC' });

const chartConfig = {
  planned: { label: 'Planificada', color: 'var(--chart-4)' },
  real: { label: 'Real (primera siembra)', color: 'var(--chart-1)' },
} satisfies ChartConfig;

/** Cómo viene cada lote contra el plan, para el tooltip. */
function statusOf(planned: number | null, real: number | null, today: number): string {
  if (real !== null && planned !== null) {
    const diff = real - planned;
    if (diff === 0) return 'en fecha';
    const days = Math.abs(diff) === 1 ? '1 día' : `${Math.abs(diff)} días`;
    return diff < 0 ? `${days} antes` : `${days} después`;
  }
  if (real !== null) return 'sembrado sin fecha planificada';
  if (planned !== null && planned < today) {
    const late = today - planned;
    return `atrasado ${late === 1 ? '1 día' : `${late} días`}`;
  }
  return 'por sembrar';
}

interface PlanCalendarProps {
  plan: CampaignPlan;
  campaign: Campaign;
}

/**
 * Calendario de siembra (gantt simple): por cada cultivo del plan, la semana planificada contra la semana de la primera
 * siembra real, sobre los meses de la campaña. Es el gráfico de barras horizontales de Cashmere con barras de rango.
 */
export default function PlanCalendar({ plan, campaign }: PlanCalendarProps) {
  const today = toDay(todayIso());
  const start = toDay(campaign.startsOn);
  const end = toDay(campaign.endsOn);

  const data = planRows(plan)
    .flatMap(({ lot, entry }) => (entry ? [{ lot, entry }] : []))
    .filter(({ entry }) => entry.plannedSowingDate || entry.actualSowingDate)
    .map(({ lot, entry }) => {
      const planned = entry.plannedSowingDate ? toDay(entry.plannedSowingDate) : null;
      const real = entry.actualSowingDate ? toDay(entry.actualSowingDate) : null;
      return {
        label: `${lot.lotName} · ${cropLabel(entry.crop)}${entry.sequence === 'Second' ? ' 2da' : ''}`,
        status: statusOf(planned, real, today),
        planned: planned === null ? undefined : [planned, planned + WEEK],
        real: real === null ? undefined : [real, real + WEEK],
      };
    });

  if (data.length === 0) {
    return (
      <Empty className="border-border rounded-xl border border-dashed">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <MdOutlineCalendarMonth aria-hidden />
          </EmptyMedia>
          <EmptyTitle>Sin fechas para mostrar</EmptyTitle>
          <EmptyDescription>
            Cargá la siembra planificada de cada lote para verla en el calendario.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  // Un tick por mes de la campaña.
  const ticks: number[] = [];
  const cursor = new Date(start * DAY_MS);
  cursor.setUTCDate(1);
  while (Math.round(cursor.getTime() / DAY_MS) <= end) {
    const day = Math.round(cursor.getTime() / DAY_MS);
    if (day >= start) ticks.push(day);
    cursor.setUTCMonth(cursor.getUTCMonth() + 1);
  }

  return (
    <div className="flex flex-col gap-2">
      <ChartContainer
        config={chartConfig}
        className="aspect-auto w-full"
        style={{ height: data.length * ROW_HEIGHT + 72 }}
        role="img"
        aria-label={`Calendario de siembra de la campaña ${campaign.name}: ${data
          .map((row) => `${row.label}, ${row.status}`)
          .join('; ')}`}
      >
        <BarChart
          data={data}
          layout="vertical"
          barGap={2}
          barSize={10}
          margin={{ left: 8, right: 16 }}
        >
          <CartesianGrid horizontal={false} />
          <XAxis
            type="number"
            domain={[start, end]}
            ticks={ticks}
            tickFormatter={(day: number) => MONTH.format(new Date(day * DAY_MS)).replace('.', '')}
            tickLine={false}
            axisLine={false}
          />
          <YAxis type="category" dataKey="label" width={160} tickLine={false} axisLine={false} />
          <ReferenceLine
            x={today}
            stroke="var(--foreground)"
            strokeWidth={2}
            label={{ value: 'Hoy', position: 'top', fill: 'var(--foreground)', fontSize: 12 }}
          />
          <ChartTooltip
            cursor={false}
            content={
              <ChartTooltipContent
                labelFormatter={(_, payload) => {
                  const row = payload?.[0]?.payload as
                    { label: string; status: string } | undefined;
                  return row ? `${row.label} · ${row.status}` : null;
                }}
                formatter={(value, name) => (
                  <span className="flex w-full justify-between gap-3">
                    <span className="text-muted-foreground">
                      {chartConfig[name as keyof typeof chartConfig]?.label}
                    </span>
                    <span className="text-foreground font-medium tabular-nums">
                      {Array.isArray(value) ? formatFullDate(fromDay(Number(value[0]))) : ''}
                    </span>
                  </span>
                )}
              />
            }
          />
          <ChartLegend content={<ChartLegendContent />} />
          <Bar dataKey="planned" fill="var(--color-planned)" radius={999} />
          <Bar dataKey="real" fill="var(--color-real)" radius={999} />
        </BarChart>
      </ChartContainer>
      <p className="text-caption text-muted-foreground">
        Cada barra es una semana. La real es la de la primera actividad de Siembra en proceso o
        finalizada del lote.
      </p>
    </div>
  );
}

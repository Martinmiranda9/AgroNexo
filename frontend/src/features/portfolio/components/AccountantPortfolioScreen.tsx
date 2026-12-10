'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  MdChevronLeft,
  MdChevronRight,
  MdOutlineBusinessCenter,
  MdOutlineDescription,
  MdOutlineErrorOutline,
  MdOutlineSchedule,
} from 'react-icons/md';
import { changeMonthlyCloseAction } from '@/core/actions/tax-documents.action';
import {
  PORTFOLIO_FILTERS,
  PORTFOLIO_FILTER_LABEL,
  filterPortfolioRows,
  type AccountantPortfolio,
  type PortfolioAlert,
  type PortfolioFilter,
  type PortfolioRow,
} from '@/core/models/accountant-portfolio.model';
import { taxDeadlineName } from '@/core/models/tax-deadline.model';
import {
  MONTHLY_CLOSE_LABEL,
  closeOptionsFor,
  shiftTaxMonth,
  taxMonthLabel,
  taxMonthName,
  type MonthlyCloseStatus,
} from '@/core/models/tax-document.model';
import { TAX_ALERT_REASON_TEXT, TAX_LIGHT_LABEL } from '@/core/models/tax-entity.model';
import { failureCopy } from '@/features/farms/components/dashboard/FormDrawer';
import {
  TAX_LIGHT_BADGE,
  formatCheckedOn,
  taxDeadlineShortDate,
} from '@/features/farms/lib/tax-view';
import { ROUTES, farmSectionRoute } from '@/shared/constants/routes';
import { Badge, BadgeDot } from '@/ui/components/Badge';
import { Button } from '@/ui/components/Button';
import { Card } from '@/ui/components/Card';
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
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/ui/components/Empty';
import { IconButton } from '@/ui/components/IconButton';
import { NativeSelect, NativeSelectOption } from '@/ui/components/NativeSelect';
import { Progress } from '@/ui/components/Progress';
import { StatStrip, StatStripItem } from '@/ui/components/StatStrip';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/ui/components/Table';
import { toast } from '@/ui/components/Toaster';
import { ToggleGroup, ToggleGroupItem } from '@/ui/components/ToggleGroup';

interface AccountantPortfolioScreenProps {
  portfolio: AccountantPortfolio;
  toolbar?: ReactNode;
}

/** Cuántos avisos se ven antes de "Ver todos". */
const SHOWN_ALERTS = 5;

/** "en 4 días", "hoy", "hace 2 días". */
function daysLabel(days: number): string {
  if (days === 0) return 'hoy';
  if (days === 1) return 'mañana';
  if (days === -1) return 'ayer';
  return days > 0 ? `en ${days} días` : `hace ${-days} días`;
}

/** Título, detalle, acción y destino de un aviso. */
function describeAlert(alert: PortfolioAlert, month: string) {
  const where = alert.farmName;
  switch (alert.kind) {
    case 'FiscalRed':
      return {
        title: `${alert.legalName} · ${alert.reasons.map((r) => TAX_ALERT_REASON_TEXT[r]).join(' ')}`,
        detail: `${where} · CUIT ${alert.cuit}`,
        action: alert.reasons.includes('NeverChecked') ? 'Cargar consulta' : 'Ver datos fiscales',
        href: farmSectionRoute(alert.farmId, 'taxData'),
        tone: 'red' as const,
      };
    case 'DeadlineOverdue':
    case 'DeadlineThisWeek': {
      const deadline = alert.deadline!;
      const name = taxDeadlineName(deadline);
      return {
        title: `${name} ${deadline.isOverdue ? 'venció' : 'vence'} el ${taxDeadlineShortDate(deadline.dueOn)}`,
        detail: `${alert.legalName} · ${where} · ${daysLabel(deadline.daysUntilDue)}`,
        action: 'Ver vencimientos',
        href: farmSectionRoute(alert.farmId, 'taxData'),
        tone: deadline.isOverdue ? ('red' as const) : ('orange' as const),
      };
    }
    default: {
      const n = alert.missingCount ?? 0;
      return {
        title: `${alert.legalName} · ${n === 1 ? 'falta 1 documento' : `faltan ${n} documentos`} de ${taxMonthName(month)}`,
        detail: where,
        action: 'Ver documentos',
        href: `${farmSectionRoute(alert.farmId, 'taxDocuments')}?month=${month}`,
        tone: 'gray' as const,
      };
    }
  }
}

const ALERT_ICON = {
  red: MdOutlineErrorOutline,
  orange: MdOutlineSchedule,
  gray: MdOutlineDescription,
};

const ALERT_TONE = {
  red: 'bg-destructive/10 text-destructive',
  orange: 'bg-pop-yellow text-pop-yellow-foreground',
  gray: 'bg-muted text-muted-foreground',
};

/**
 * Cartera del contador (M14.5): los CUIT de todos los campos donde está en el equipo, lo que hay que atender primero
 * (semáforo en rojo, vencimientos y documentos que faltan) y el cierre del mes de cada cliente.
 */
export default function AccountantPortfolioScreen({
  portfolio,
  toolbar,
}: AccountantPortfolioScreenProps) {
  const router = useRouter();
  const [filter, setFilter] = useState<PortfolioFilter>('all');
  const [showAllAlerts, setShowAllAlerts] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<PortfolioRow | null>(null);

  const { month, currentMonth, summary } = portfolio;
  const monthName = taxMonthName(month);
  const rows = filterPortfolioRows(portfolio.rows, filter);
  const alerts = showAllAlerts ? portfolio.alerts : portfolio.alerts.slice(0, SHOWN_ALERTS);
  const farmCount = new Set(portfolio.rows.flatMap((r) => r.farms.map((f) => f.farmId))).size;
  const closeOptions = closeOptionsFor(month, currentMonth);

  const goToMonth = (next: string) =>
    router.push(`${ROUTES.portfolio}?month=${encodeURIComponent(next)}`, { scroll: false });

  const changeClose = async (row: PortfolioRow, status: MonthlyCloseStatus) => {
    setBusyId(row.taxEntityId);
    const outcome = await changeMonthlyCloseAction(
      row.farms[0].farmId,
      row.taxEntityId,
      month,
      status
    );
    setBusyId(null);
    if (outcome.status === 'ok') {
      toast.success(
        `${monthName.charAt(0).toUpperCase()}${monthName.slice(1)} quedó ${MONTHLY_CLOSE_LABEL[status].toLowerCase()}`,
        {
          description: row.legalName,
        }
      );
      router.refresh();
    } else {
      toast.error(failureCopy(outcome));
    }
  };

  const pickClose = (row: PortfolioRow, status: MonthlyCloseStatus) => {
    if (status === 'Closed' && row.missingCount > 0) setConfirming(row);
    else void changeClose(row, status);
  };

  const header = (
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="text-foreground text-3xl font-semibold tracking-tight">Cartera</h1>
        <p className="text-body-sm text-muted-foreground">
          {summary.taxEntityCount === 0
            ? 'Los CUIT de los campos donde estás en el equipo.'
            : `${summary.taxEntityCount} ${summary.taxEntityCount === 1 ? 'CUIT' : 'CUIT'} de ${farmCount} ${farmCount === 1 ? 'campo' : 'campos'}. Lo que hay que atender primero, arriba.`}
        </p>
      </div>
      <div className="flex items-center gap-3">
        <div role="group" aria-label="Mes que se cierra" className="flex items-center gap-1">
          <IconButton
            type="button"
            variant="outline"
            aria-label="Mes anterior"
            onClick={() => goToMonth(shiftTaxMonth(month, -1))}
          >
            <MdChevronLeft aria-hidden />
          </IconButton>
          <strong
            aria-live="polite"
            className="text-body text-foreground min-w-36 text-center font-semibold first-letter:uppercase"
          >
            {taxMonthLabel(month)}
          </strong>
          <IconButton
            type="button"
            variant="outline"
            aria-label="Mes siguiente"
            disabled={month >= currentMonth}
            onClick={() => goToMonth(shiftTaxMonth(month, 1))}
          >
            <MdChevronRight aria-hidden />
          </IconButton>
        </div>
        {toolbar}
      </div>
    </header>
  );

  if (portfolio.rows.length === 0) {
    return (
      <div className="mx-auto flex max-w-[1180px] flex-col gap-6 px-4 pt-4 pb-10 sm:px-6">
        {header}
        <Card>
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <MdOutlineBusinessCenter aria-hidden />
              </EmptyMedia>
              <EmptyTitle>Todavía no tenés clientes en la cartera</EmptyTitle>
              <EmptyDescription>
                Cuando un productor te sume al equipo de su campo y cargue el CUIT, lo vas a ver acá
                con su estado fiscal, sus documentos y sus vencimientos.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button variant="outline" asChild>
                <Link href={ROUTES.matches}>Ver solicitudes</Link>
              </Button>
            </EmptyContent>
          </Empty>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-6 px-4 pt-4 pb-10 sm:px-6">
      {header}

      <StatStrip aria-label="Resumen de la cartera">
        <StatStripItem
          label="Con problemas fiscales"
          value={summary.redCount}
          description={
            summary.orangeCount > 0 ? `y ${summary.orangeCount} para revisar` : undefined
          }
        />
        <StatStripItem
          label="Vencimientos esta semana"
          value={summary.dueThisWeekCount}
          description={
            summary.overdueCount > 0 ? `y ${summary.overdueCount} ya vencidos` : undefined
          }
        />
        <StatStripItem
          label="Documentos que faltan"
          value={summary.missingDocumentCount}
          description={`de ${monthName}`}
        />
        <StatStripItem
          label={`${monthName.charAt(0).toUpperCase()}${monthName.slice(1)} cerrado`}
          value={`${summary.closedCount} de ${summary.taxEntityCount}`}
          description="CUIT"
        />
      </StatStrip>

      <Card role="region" aria-labelledby="portfolio-alerts" className="flex flex-col">
        <div className="flex flex-wrap items-center gap-3 p-4">
          <div className="min-w-0 flex-1">
            <h2 id="portfolio-alerts" className="text-body text-foreground font-semibold">
              Para atender
            </h2>
            <p className="text-body-sm text-muted-foreground">
              Primero el estado fiscal en rojo, después los vencimientos y al final los documentos
              que faltan.
            </p>
          </div>
          {portfolio.alerts.length > 0 && (
            <Badge variant="destructive">
              {portfolio.alerts.length} {portfolio.alerts.length === 1 ? 'aviso' : 'avisos'}
            </Badge>
          )}
        </div>
        {portfolio.alerts.length === 0 ? (
          <p className="text-body-sm text-muted-foreground border-border border-t p-4">
            Nada para atender: todo en orden.
          </p>
        ) : (
          <ul aria-label="Avisos">
            {alerts.map((alert, i) => {
              const item = describeAlert(alert, month);
              const Icon = ALERT_ICON[item.tone];
              return (
                <li
                  key={`${alert.kind}-${alert.taxEntityId}-${alert.deadline?.id ?? i}`}
                  className="border-border grid grid-cols-[2.25rem_minmax(0,1fr)] items-center gap-x-3 gap-y-2 border-t px-4 py-3 sm:grid-cols-[2.25rem_minmax(0,1fr)_auto]"
                >
                  <span
                    aria-hidden
                    className={`grid size-9 place-items-center rounded-full ${ALERT_TONE[item.tone]}`}
                  >
                    <Icon size={18} />
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <strong className="text-body text-foreground font-semibold">
                      {item.title}
                    </strong>
                    <span className="text-body-sm text-muted-foreground">{item.detail}</span>
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    asChild
                    className="col-span-2 justify-self-start sm:col-span-1"
                  >
                    <Link href={item.href}>{item.action}</Link>
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
        {portfolio.alerts.length > SHOWN_ALERTS && (
          <div className="border-border border-t px-4 py-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setShowAllAlerts((v) => !v)}
            >
              {showAllAlerts ? 'Ver menos' : `Ver los ${portfolio.alerts.length} avisos`}
            </Button>
          </div>
        )}
      </Card>

      <Card role="region" aria-labelledby="portfolio-clients" className="flex flex-col">
        <div className="flex flex-col gap-3 p-4">
          <div>
            <h2 id="portfolio-clients" className="text-body text-foreground font-semibold">
              Clientes
            </h2>
            <p className="text-body-sm text-muted-foreground">
              Cada CUIT con su estado fiscal, los documentos de {monthName}, el próximo vencimiento
              y el cierre.
            </p>
          </div>
          <ToggleGroup
            aria-label="Filtrar clientes"
            value={[filter]}
            onValueChange={(next) => {
              if (next[0]) setFilter(next[0] as PortfolioFilter);
            }}
            className="flex-wrap"
          >
            {PORTFOLIO_FILTERS.map((option) => (
              <ToggleGroupItem key={option} value={option}>
                {PORTFOLIO_FILTER_LABEL[option]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
        <div className="border-border overflow-x-auto border-t">
          <Table aria-label="Clientes" className="min-w-[960px]">
            <TableHeader>
              <TableRow>
                <TableHead>Cliente</TableHead>
                <TableHead>Campos</TableHead>
                <TableHead>Estado fiscal</TableHead>
                <TableHead>Documentos</TableHead>
                <TableHead>Próximo vencimiento</TableHead>
                <TableHead>Cierre de {monthName}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => {
                const selectId = `close-${row.taxEntityId}`;
                return (
                  <TableRow key={row.taxEntityId}>
                    <TableCell>
                      <span className="flex flex-col">
                        <strong className="text-foreground font-semibold">{row.legalName}</strong>
                        <span className="text-caption text-muted-foreground tabular-nums">
                          {row.cuit}
                          {row.producerName !== row.legalName ? ` · ${row.producerName}` : ''}
                        </span>
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="flex flex-wrap gap-x-2">
                        {row.farms.map((farm) => (
                          <Link
                            key={farm.farmId}
                            href={farmSectionRoute(farm.farmId, 'taxData')}
                            className="text-foreground hover:underline"
                          >
                            {farm.name}
                          </Link>
                        ))}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge variant={TAX_LIGHT_BADGE[row.light]}>
                        <BadgeDot />
                        {TAX_LIGHT_LABEL[row.light]}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {row.expectedCount === 0 ? (
                        <span className="text-muted-foreground">Nada esperado</span>
                      ) : (
                        <span className="flex min-w-28 flex-col gap-1">
                          <span className="text-caption text-muted-foreground tabular-nums">
                            {row.receivedCount} de {row.expectedCount} recibidos
                          </span>
                          <Progress
                            size="thin"
                            value={Math.round((row.receivedCount * 100) / row.expectedCount)}
                            aria-label={`${row.receivedCount} de ${row.expectedCount} documentos recibidos de ${row.legalName}`}
                          />
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      {row.nextDeadline ? (
                        <span className="flex flex-col">
                          <strong className="text-foreground font-semibold">
                            {taxDeadlineName(row.nextDeadline)}
                          </strong>
                          <span
                            className={`text-caption tabular-nums ${row.nextDeadline.isOverdue ? 'text-destructive' : 'text-muted-foreground'}`}
                          >
                            {row.nextDeadline.isOverdue ? 'Venció el ' : ''}
                            {formatCheckedOn(row.nextDeadline.dueOn).replace(/\/\d{4}$/, '')},{' '}
                            {daysLabel(row.nextDeadline.daysUntilDue)}
                          </span>
                        </span>
                      ) : (
                        <span className="text-muted-foreground">Sin vencimientos</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <label htmlFor={selectId} className="sr-only">
                        Cierre de {monthName} de {row.legalName}
                      </label>
                      <NativeSelect
                        id={selectId}
                        size="sm"
                        value={row.closeStatus}
                        disabled={busyId === row.taxEntityId}
                        onChange={(event) =>
                          pickClose(row, event.target.value as MonthlyCloseStatus)
                        }
                      >
                        {closeOptions.map((status) => (
                          <NativeSelectOption key={status} value={status}>
                            {MONTHLY_CLOSE_LABEL[status]}
                          </NativeSelectOption>
                        ))}
                      </NativeSelect>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          {rows.length === 0 && (
            <p className="text-body-sm text-muted-foreground p-4">Ningún cliente con ese filtro.</p>
          )}
        </div>
      </Card>

      <Dialog open={confirming !== null} onOpenChange={(open) => !open && setConfirming(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              ¿Cerrar {monthName} de {confirming?.legalName ?? 'este cliente'}?
            </DialogTitle>
            <DialogDescription>
              {confirming?.missingCount === 1
                ? 'Falta 1 documento de lo que se esperaba.'
                : `Faltan ${confirming?.missingCount ?? 0} documentos de lo que se esperaba.`}{' '}
              Con el mes cerrado no se suben ni se borran documentos hasta reabrirlo.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" size="lg" onClick={() => setConfirming(null)}>
              Volver
            </Button>
            <Button
              type="button"
              size="lg"
              onClick={() => {
                const row = confirming;
                setConfirming(null);
                if (row) void changeClose(row, 'Closed');
              }}
            >
              Cerrar igual
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

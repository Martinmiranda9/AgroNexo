import type { TaxDeadlineKind } from './tax-deadline.model';
import type { MonthlyCloseStatus } from './tax-document.model';
import type { TaxAlertReason, TaxTrafficLight } from './tax-entity.model';

/** Qué tipo de aviso es (`PortfolioAlertKind` del backend); el orden es el de importancia. */
export type PortfolioAlertKind =
  'FiscalRed' | 'DeadlineOverdue' | 'DeadlineThisWeek' | 'MissingDocuments';

export interface PortfolioDeadline {
  id: string;
  kind: TaxDeadlineKind;
  title: string | null;
  /** `AAAA-MM-DD`. */
  dueOn: string;
  daysUntilDue: number;
  isOverdue: boolean;
}

/** Un CUIT de la cartera (`PortfolioRowResponse`). */
export interface PortfolioRow {
  taxEntityId: string;
  cuit: string;
  legalName: string;
  producerName: string;
  farms: { farmId: string; name: string }[];
  light: TaxTrafficLight;
  reasons: TaxAlertReason[];
  daysSinceCheck: number | null;
  expectedCount: number;
  receivedCount: number;
  missingCount: number;
  nextDeadline: PortfolioDeadline | null;
  overdueCount: number;
  dueThisWeekCount: number;
  closeStatus: MonthlyCloseStatus;
}

export interface PortfolioAlert {
  kind: PortfolioAlertKind;
  taxEntityId: string;
  cuit: string;
  legalName: string;
  farmId: string;
  farmName: string;
  reasons: TaxAlertReason[];
  deadline: PortfolioDeadline | null;
  missingCount: number | null;
}

/** La cartera del contador (`AccountantPortfolioResponse`). */
export interface AccountantPortfolio {
  /** El mes de los documentos y del cierre, `AAAA-MM`. */
  month: string;
  currentMonth: string;
  summary: {
    taxEntityCount: number;
    redCount: number;
    orangeCount: number;
    overdueCount: number;
    dueThisWeekCount: number;
    missingDocumentCount: number;
    closedCount: number;
  };
  rows: PortfolioRow[];
  alerts: PortfolioAlert[];
}

/** Cómo se filtra la tabla de clientes. */
export type PortfolioFilter = 'all' | 'problems' | 'missing' | 'open';

export const PORTFOLIO_FILTER_LABEL: Record<PortfolioFilter, string> = {
  all: 'Todos',
  problems: 'Con problemas',
  missing: 'Faltan documentos',
  open: 'Sin cerrar',
};
export const PORTFOLIO_FILTERS = Object.keys(PORTFOLIO_FILTER_LABEL) as PortfolioFilter[];

export function filterPortfolioRows(rows: PortfolioRow[], filter: PortfolioFilter): PortfolioRow[] {
  switch (filter) {
    case 'problems':
      return rows.filter((r) => r.light !== 'Green');
    case 'missing':
      return rows.filter((r) => r.missingCount > 0);
    case 'open':
      return rows.filter((r) => r.closeStatus !== 'Closed');
    default:
      return rows;
  }
}

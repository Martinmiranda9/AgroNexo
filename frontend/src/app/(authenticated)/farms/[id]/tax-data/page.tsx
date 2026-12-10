import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { getFarmTaxEntitiesAction } from '@/core/actions/tax-entities.action';
import { getTaxDeadlinesAction } from '@/core/actions/tax-deadlines.action';
import { getTaxStatusHistoryAction } from '@/core/actions/tax-status.action';
import type { TaxDeadline, TaxDeadlineTemplate } from '@/core/models/tax-deadline.model';
import type { TaxStatusRecord } from '@/core/models/tax-entity.model';
import { HeaderActions } from '@/features/app-shell';
import BackendUnavailable from '@/features/auth/components/BackendUnavailable';
import { FarmSectionLayout, FarmTaxDataScreen } from '@/features/farms';
import { loadFarmWorkspace } from '@/features/farms/server/load-farm-workspace';
import { ROUTES } from '@/shared/constants/routes';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Datos fiscales del campo' };

interface FarmTaxDataPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ campaign?: string }>;
}

/**
 * Solapa Datos fiscales de un campo: el CUIT con el que se factura, su estado fiscal, sus vencimientos y el historial
 * de consultas. Solo
 * para el productor y el contador.
 */
export default async function FarmTaxDataPage({ params, searchParams }: FarmTaxDataPageProps) {
  const [{ id }, { campaign }] = await Promise.all([params, searchParams]);

  const [load, taxEntities] = await Promise.all([
    loadFarmWorkspace(id, campaign),
    getFarmTaxEntitiesAction(id),
  ]);
  if (load.status === 'backend-unavailable') return <BackendUnavailable />;
  if (taxEntities.status === 'unauthorized') redirect(ROUTES.login);
  if (taxEntities.status === 'not-found') notFound();

  const ready = taxEntities.status === 'ok' || taxEntities.status === 'forbidden';

  // El historial y los vencimientos de cada CUIT; si alguno no llega, la solapa se muestra igual, sin eso.
  const histories: Record<string, TaxStatusRecord[]> = {};
  const deadlines: Record<string, { deadlines: TaxDeadline[]; templates: TaxDeadlineTemplate[] }> =
    {};
  if (taxEntities.status === 'ok') {
    const [historyResults, deadlineResults] = await Promise.all([
      Promise.all(taxEntities.taxEntities.map((t) => getTaxStatusHistoryAction(id, t.id))),
      Promise.all(taxEntities.taxEntities.map((t) => getTaxDeadlinesAction(id, t.id))),
    ]);
    taxEntities.taxEntities.forEach((t, i) => {
      const history = historyResults[i];
      if (history.status === 'ok') histories[t.id] = history.history;
      const result = deadlineResults[i];
      if (result.status === 'ok')
        deadlines[t.id] = { deadlines: result.deadlines, templates: result.templates };
    });
  }

  return (
    <FarmSectionLayout user={load.user} farmId={id} section="taxData">
      {load.status === 'ok' && ready && (
        <FarmTaxDataScreen
          dashboard={load.dashboard}
          taxEntities={taxEntities.status === 'ok' ? taxEntities.taxEntities : null}
          histories={histories}
          deadlines={deadlines}
          toolbar={<HeaderActions />}
        />
      )}
    </FarmSectionLayout>
  );
}

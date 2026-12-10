import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { getFarmTaxEntitiesAction } from '@/core/actions/tax-entities.action';
import { getTaxDocumentMonthAction } from '@/core/actions/tax-documents.action';
import { isTaxMonth, type TaxDocumentMonth } from '@/core/models/tax-document.model';
import { HeaderActions } from '@/features/app-shell';
import BackendUnavailable from '@/features/auth/components/BackendUnavailable';
import { FarmSectionLayout, FarmTaxDocumentsScreen } from '@/features/farms';
import { loadFarmWorkspace } from '@/features/farms/server/load-farm-workspace';
import { ROUTES } from '@/shared/constants/routes';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Documentos del campo' };

interface FarmTaxDocumentsPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ campaign?: string; month?: string }>;
}

/**
 * Solapa Documentos de un campo: lo que se espera cada mes de cada CUIT, lo que se subió y lo que falta. Solo para el
 * productor y el contador. El mes va en `?month=AAAA-MM`; sin él (o con uno inválido), el mes en curso.
 */
export default async function FarmTaxDocumentsPage({
  params,
  searchParams,
}: FarmTaxDocumentsPageProps) {
  const [{ id }, { campaign, month }] = await Promise.all([params, searchParams]);
  const selectedMonth = isTaxMonth(month) ? month : undefined;

  const [load, taxEntities] = await Promise.all([
    loadFarmWorkspace(id, campaign),
    getFarmTaxEntitiesAction(id),
  ]);
  if (load.status === 'backend-unavailable') return <BackendUnavailable />;
  if (taxEntities.status === 'unauthorized') redirect(ROUTES.login);
  if (taxEntities.status === 'not-found') notFound();

  const ready = taxEntities.status === 'ok' || taxEntities.status === 'forbidden';

  // El mes de cada CUIT; si alguno no llega, la solapa lo dice y el resto se ve igual.
  const months: Record<string, TaxDocumentMonth> = {};
  if (taxEntities.status === 'ok') {
    const results = await Promise.all(
      taxEntities.taxEntities.map((t) => getTaxDocumentMonthAction(id, t.id, selectedMonth))
    );
    results.forEach((result, i) => {
      if (result.status === 'ok') months[taxEntities.taxEntities[i].id] = result.month;
    });
  }

  return (
    <FarmSectionLayout user={load.user} farmId={id} section="taxDocuments">
      {load.status === 'ok' && ready && (
        <FarmTaxDocumentsScreen
          dashboard={load.dashboard}
          taxEntities={taxEntities.status === 'ok' ? taxEntities.taxEntities : null}
          months={months}
          toolbar={<HeaderActions />}
        />
      )}
    </FarmSectionLayout>
  );
}

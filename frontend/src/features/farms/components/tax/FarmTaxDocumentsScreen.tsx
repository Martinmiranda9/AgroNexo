'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  MdChevronLeft,
  MdChevronRight,
  MdErrorOutline,
  MdOutlineChecklist,
  MdOutlineDelete,
  MdOutlineDescription,
  MdOutlineEdit,
  MdOutlineFileDownload,
  MdOutlineFileUpload,
  MdOutlineImage,
  MdOutlineLock,
  MdOutlineTaskAlt,
  MdOutlineWarningAmber,
} from 'react-icons/md';
import {
  changeMonthlyCloseAction,
  deleteTaxDocumentAction,
  markTaxDocumentReceivedAction,
  reviewTaxDocumentAction,
} from '@/core/actions/tax-documents.action';
import type { FarmDashboard } from '@/core/models/farm-dashboard.model';
import {
  MONTHLY_CLOSE_LABEL,
  closeOptionsFor,
  formatFileSize,
  shiftTaxMonth,
  taxDocumentName,
  taxMonthLabel,
  taxMonthName,
  type ExpectedDocument,
  type MonthlyCloseStatus,
  type TaxDocument,
  type TaxDocumentMonth,
} from '@/core/models/tax-document.model';
import type { FarmTaxEntity } from '@/core/models/tax-entity.model';
import { farmSectionRoute, taxDocumentFileApiRoute } from '@/shared/constants/routes';
import { Alert, AlertDescription } from '@/ui/components/Alert';
import { Badge } from '@/ui/components/Badge';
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
import IconContainer from '@/ui/components/IconContainer';
import { NativeSelect, NativeSelectOption } from '@/ui/components/NativeSelect';
import { Progress } from '@/ui/components/Progress';
import { toast } from '@/ui/components/Toaster';
import { formatCheckedOn } from '../../lib/tax-view';
import { failureCopy } from '../dashboard/FormDrawer';
import FarmWorkspaceFrame from '../workspace/FarmWorkspaceFrame';
import TaxDocumentUploadDrawer, { type TaxDocumentUploadPreset } from './TaxDocumentUploadDrawer';
import TaxExpectedDocumentsDrawer from './TaxExpectedDocumentsDrawer';

interface FarmTaxDocumentsScreenProps {
  dashboard: FarmDashboard;
  /** Los CUIT del campo; `null` si quien mira no es el productor ni el contador (403). */
  taxEntities: FarmTaxEntity[] | null;
  /** El mes de cada CUIT, por id; los que no llegaron no vienen. */
  months: Record<string, TaxDocumentMonth>;
  toolbar?: ReactNode;
}

const DEFAULT_PRESET: TaxDocumentUploadPreset = { type: 'SalesInvoice', checklistItemId: null };

/** "5/11" de la fecha ISO en hora argentina. */
const shortDate = (iso: string) =>
  formatCheckedOn(new Date(Date.parse(iso) - 3 * 3_600_000).toISOString().slice(0, 10)).replace(
    /\/\d{4}$/,
    ''
  );

/** Lo que va debajo del nombre de un documento: archivo, lote y quién lo cargó. */
function documentMeta(document: TaxDocument, lotName: string | null, isOwnerViewer: boolean) {
  const parts: string[] = [];
  parts.push(
    document.hasFile && document.fileName
      ? `${document.fileName}${document.sizeBytes ? ` · ${formatFileSize(document.sizeBytes)}` : ''}`
      : 'Sin archivo'
  );
  if (lotName) parts.push(lotName);
  const who =
    document.receivedBy.role === null && isOwnerViewer
      ? document.hasFile
        ? 'Subiste'
        : 'Lo marcaste'
      : `${document.hasFile ? 'Subió' : 'Lo marcó'} ${document.receivedBy.name}`;
  parts.push(`${who} el ${shortDate(document.receivedAt)}`);
  if (!document.checklistItemId) parts.push('No estaba en lo esperado');
  return parts;
}

interface MonthSectionProps {
  farmId: string;
  taxEntity: FarmTaxEntity;
  month: TaxDocumentMonth;
  lotNames: Record<string, string>;
  canEdit: boolean;
  isAccountant: boolean;
  isOwner: boolean;
  /** Varios CUIT: cada uno lleva su botón de subir. */
  several: boolean;
  onUpload: (preset: TaxDocumentUploadPreset) => void;
  onEditExpected: () => void;
}

function MonthSection({
  farmId,
  taxEntity,
  month,
  lotNames,
  canEdit,
  isAccountant,
  isOwner,
  several,
  onUpload,
  onEditExpected,
}: MonthSectionProps) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<TaxDocument | null>(null);
  const [deletePending, setDeletePending] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const monthName = taxMonthName(month.month);
  const isCurrent = month.month === month.currentMonth;
  const missing = month.expected.filter((e) => !e.received);
  const documentsById = new Map(month.documents.map((d) => [d.id, d]));
  const titleId = `tax-docs-${taxEntity.id}`;
  // Con el mes cerrado sus documentos no cambian (el backend también lo corta).
  const closed = month.close.status === 'Closed';
  const editDocs = canEdit && !closed;
  const closeSelectId = `${titleId}-close`;

  const changeClose = (status: MonthlyCloseStatus) =>
    run(
      'close',
      () => changeMonthlyCloseAction(farmId, taxEntity.id, month.month, status),
      `${monthName.charAt(0).toUpperCase()}${monthName.slice(1)} quedó ${MONTHLY_CLOSE_LABEL[status].toLowerCase()}`,
      `CUIT ${taxEntity.formattedCuit}`
    );

  const run = async (
    id: string,
    action: () => Promise<{ status: string }>,
    success: string,
    detail: string
  ) => {
    setBusyId(id);
    const outcome = await action();
    setBusyId(null);
    if (outcome.status === 'ok') {
      toast.success(success, { description: detail });
      router.refresh();
    } else {
      toast.error(failureCopy(outcome as Parameters<typeof failureCopy>[0]));
    }
  };

  const markReceived = (item: ExpectedDocument) =>
    run(
      item.id,
      () =>
        markTaxDocumentReceivedAction(farmId, taxEntity.id, {
          month: month.month,
          type: item.type,
          description: item.description,
          checklistItemId: item.id,
          lotId: null,
        }),
      'Lo marcaste como recibido',
      taxDocumentName(item)
    );

  const review = (document: TaxDocument, reviewed: boolean) =>
    run(
      document.id,
      () => reviewTaxDocumentAction(farmId, taxEntity.id, document.id, reviewed),
      reviewed ? 'Lo marcaste como revisado' : 'Le sacaste la revisión',
      taxDocumentName(document)
    );

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeletePending(true);
    setDeleteError(null);
    const outcome = await deleteTaxDocumentAction(farmId, taxEntity.id, deleting.id);
    setDeletePending(false);
    if (outcome.status === 'ok') {
      toast.error('Borraste el documento', { description: taxDocumentName(deleting) });
      setDeleting(null);
      router.refresh();
      return;
    }
    setDeleteError(failureCopy(outcome));
  };

  return (
    <div className="flex flex-col gap-4">
      {(isAccountant && canEdit) || month.close.status !== 'Pending' ? (
        <div className="flex flex-wrap items-center gap-2">
          {isAccountant && canEdit ? (
            <>
              <label htmlFor={closeSelectId} className="text-body-sm text-foreground font-medium">
                Cierre de {monthName}
              </label>
              <NativeSelect
                id={closeSelectId}
                size="sm"
                value={month.close.status}
                disabled={busyId === 'close'}
                onChange={(event) => void changeClose(event.target.value as MonthlyCloseStatus)}
              >
                {closeOptionsFor(month.month, month.currentMonth).map((status) => (
                  <NativeSelectOption key={status} value={status}>
                    {MONTHLY_CLOSE_LABEL[status]}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </>
          ) : (
            <Badge variant={closed ? 'success' : 'secondary'}>
              Cierre de {monthName}: {MONTHLY_CLOSE_LABEL[month.close.status].toLowerCase()}
            </Badge>
          )}
        </div>
      ) : null}

      {closed && (
        <Alert variant="info" role="status">
          <MdOutlineLock aria-hidden />
          <AlertDescription>
            {monthName.charAt(0).toUpperCase()}
            {monthName.slice(1)} está cerrado
            {month.close.changedAt ? ` desde el ${shortDate(month.close.changedAt)}` : ''}. Sus
            documentos no se suben, borran ni revisan.
            {isAccountant ? ' Para cambiar algo, pasalo a "En revisión".' : ''}
          </AlertDescription>
        </Alert>
      )}

      {isOwner && isCurrent && missing.length > 0 && (
        <Alert variant="warning" role="status">
          <MdOutlineWarningAmber aria-hidden />
          <AlertDescription>
            {missing.length === 1 ? 'Falta 1 documento' : `Faltan ${missing.length} documentos`} de{' '}
            {monthName}: {missing.map((m) => taxDocumentName(m).toLowerCase()).join(', ')}.
          </AlertDescription>
        </Alert>
      )}

      <Card role="region" aria-labelledby={`${titleId}-expected`} className="flex flex-col">
        <div className="border-border flex flex-wrap items-center gap-3 border-b p-4">
          <IconContainer tone="brand">
            <MdOutlineChecklist size={20} />
          </IconContainer>
          <div className="min-w-0 flex-1">
            <h2 id={`${titleId}-expected`} className="text-body text-foreground font-semibold">
              Lo que se espera {isCurrent ? 'este mes' : `en ${monthName}`}
            </h2>
            <p className="text-body-sm text-muted-foreground">
              CUIT {taxEntity.formattedCuit} · {month.receivedCount} de {month.expectedCount}{' '}
              recibidos
            </p>
          </div>
          {missing.length > 0 && (
            <Badge variant="warning">
              {missing.length === 1 ? 'Falta 1' : `Faltan ${missing.length}`}
            </Badge>
          )}
          {several && editDocs && (
            <Button
              type="button"
              size="sm"
              onClick={() => onUpload(DEFAULT_PRESET)}
              aria-label={`Subir documento del CUIT ${taxEntity.formattedCuit}`}
            >
              <MdOutlineFileUpload data-icon="inline-start" aria-hidden />
              Subir documento
            </Button>
          )}
          {canEdit && isCurrent && (
            <Button type="button" variant="ghost" size="sm" onClick={onEditExpected}>
              <MdOutlineEdit data-icon="inline-start" aria-hidden />
              Editar lo que se espera
            </Button>
          )}
        </div>
        {month.expectedCount > 0 && (
          <Progress
            className="px-4 pt-3"
            size="thin"
            value={Math.round((month.receivedCount * 100) / month.expectedCount)}
            aria-label={`${month.receivedCount} de ${month.expectedCount} recibidos`}
          />
        )}

        {month.expected.length === 0 ? (
          <p className="text-body-sm text-muted-foreground p-4">
            {isCurrent
              ? 'Todavía no se cargó lo que se espera cada mes. Sumá los extractos, las facturas o lo que pida el contador.'
              : `En ${monthName} no se esperaba nada.`}
          </p>
        ) : (
          <ul className="pt-2">
            {month.expected.map((item) => {
              const name = taxDocumentName(item);
              const covering = item.documentIds
                .map((id) => documentsById.get(id))
                .filter((d): d is TaxDocument => d !== undefined);
              return (
                <li
                  key={item.id}
                  className="border-border grid grid-cols-[2.5rem_minmax(0,1fr)] items-center gap-x-3 gap-y-2 border-t px-4 py-3 sm:grid-cols-[2.5rem_minmax(0,1fr)_auto]"
                >
                  <IconContainer tone={item.received ? 'tint' : 'brand'}>
                    {item.received ? (
                      <MdOutlineTaskAlt size={20} />
                    ) : (
                      <MdOutlineDescription size={20} />
                    )}
                  </IconContainer>
                  <span className="flex min-w-0 flex-col">
                    <strong className="text-body text-foreground font-semibold">{name}</strong>
                    <span className="text-body-sm text-muted-foreground truncate">
                      {item.received
                        ? covering
                            .map((d) => (d.hasFile ? d.fileName : 'Recibido sin archivo'))
                            .join(', ')
                        : 'Todavía no llegó'}
                    </span>
                  </span>
                  <span className="col-span-2 flex flex-wrap items-center gap-2 sm:col-span-1 sm:justify-end">
                    <Badge variant={item.received ? 'success' : 'warning'}>
                      {item.received ? 'Recibido' : 'Falta'}
                    </Badge>
                    {!item.received && editDocs && isAccountant && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={busyId === item.id}
                        onClick={() => void markReceived(item)}
                        aria-label={`Marcar ${name} como recibido`}
                      >
                        Marcar recibido
                      </Button>
                    )}
                    {!item.received && editDocs && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => onUpload({ type: item.type, checklistItemId: item.id })}
                        aria-label={`Subir ${name}`}
                      >
                        Subir
                      </Button>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card role="region" aria-labelledby={`${titleId}-list`} className="flex flex-col">
        <div className="p-4">
          <h2 id={`${titleId}-list`} className="text-body text-foreground font-semibold">
            Documentos de {monthName}
          </h2>
          <p className="text-body-sm text-muted-foreground">
            {isAccountant
              ? 'Lo que subieron el productor y vos, y lo que marcaste como recibido sin archivo.'
              : 'Los revisa el contador. Lo que ya revisó no se puede borrar.'}
          </p>
        </div>
        {month.documents.length === 0 ? (
          <p className="text-body-sm text-muted-foreground border-border border-t p-4">
            Todavía no hay documentos de {monthName}.
          </p>
        ) : (
          <ul>
            {month.documents.map((document) => {
              const name = taxDocumentName(document);
              const reviewed = document.status === 'Reviewed';
              const lotName = document.lotId ? (lotNames[document.lotId] ?? null) : null;
              const busy = busyId === document.id;
              const isImage = document.contentType?.startsWith('image/');
              return (
                <li
                  key={document.id}
                  className="border-border grid grid-cols-[2.5rem_minmax(0,1fr)] items-center gap-x-3 gap-y-2 border-t px-4 py-3 sm:grid-cols-[2.5rem_minmax(0,1fr)_auto]"
                >
                  <IconContainer tone="tint">
                    {!document.hasFile ? (
                      <MdOutlineTaskAlt size={20} />
                    ) : isImage ? (
                      <MdOutlineImage size={20} />
                    ) : (
                      <MdOutlineDescription size={20} />
                    )}
                  </IconContainer>
                  <span className="flex min-w-0 flex-col">
                    <strong className="text-body text-foreground font-semibold">{name}</strong>
                    <span className="text-body-sm text-muted-foreground flex flex-wrap gap-x-2">
                      {documentMeta(document, lotName, isOwner).map((part, i) => (
                        <span key={part}>
                          {i > 0 && <span aria-hidden>· </span>}
                          {part}
                        </span>
                      ))}
                    </span>
                  </span>
                  <span className="col-span-2 flex flex-wrap items-center gap-2 sm:col-span-1 sm:justify-end">
                    <Badge variant={reviewed ? 'success' : 'secondary'}>
                      {reviewed ? 'Revisado' : 'Recibido'}
                    </Badge>
                    {document.hasFile && (
                      <Button variant="ghost" size="sm" asChild>
                        <a
                          href={taxDocumentFileApiRoute(farmId, taxEntity.id, document.id)}
                          download
                          aria-label={`Descargar ${document.fileName ?? name}`}
                        >
                          <MdOutlineFileDownload data-icon="inline-start" aria-hidden />
                          Descargar
                        </a>
                      </Button>
                    )}
                    {editDocs && isAccountant && (
                      <Button
                        type="button"
                        variant={reviewed ? 'ghost' : 'outline'}
                        size="sm"
                        disabled={busy}
                        onClick={() => void review(document, !reviewed)}
                        aria-label={
                          reviewed
                            ? `Sacarle la revisión a ${name}`
                            : `Marcar ${name} como revisado`
                        }
                      >
                        {reviewed ? 'Sacar revisión' : 'Marcar revisado'}
                      </Button>
                    )}
                    {editDocs && !reviewed && (
                      <IconButton
                        type="button"
                        variant="ghost"
                        size="sm"
                        aria-label={`Borrar ${name}`}
                        disabled={busy}
                        onClick={() => {
                          setDeleteError(null);
                          setDeleting(document);
                        }}
                      >
                        <MdOutlineDelete aria-hidden />
                      </IconButton>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Dialog
        open={deleting !== null}
        onOpenChange={(open) => !deletePending && !open && setDeleting(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              ¿Borrar {deleting ? taxDocumentName(deleting) : 'el documento'}?
            </DialogTitle>
            <DialogDescription>
              {deleting?.hasFile
                ? 'Se borra el documento y su archivo. No se puede deshacer.'
                : 'Se borra el documento. No se puede deshacer.'}
            </DialogDescription>
          </DialogHeader>
          {deleteError && (
            <Alert variant="destructive" role="alert">
              <MdErrorOutline aria-hidden />
              <AlertDescription>{deleteError}</AlertDescription>
            </Alert>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={() => setDeleting(null)}
              disabled={deletePending}
            >
              Volver
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="lg"
              onClick={() => void confirmDelete()}
              loading={deletePending}
              loadingText="Borrando…"
            >
              Borrar documento
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/**
 * Solapa Documentos (M14.4): lo que el contador espera cada mes de cada CUIT, lo que se subió y lo que falta, mes por
 * mes. La ven y la cargan solo el productor dueño y el contador del equipo; marcar recibido sin archivo y revisar es
 * del contador. Con el campo archivado queda en solo lectura.
 */
export default function FarmTaxDocumentsScreen({
  dashboard,
  taxEntities,
  months,
  toolbar,
}: FarmTaxDocumentsScreenProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { workspace } = dashboard;
  const archived = workspace.archivedAt !== null;
  const canEdit = taxEntities !== null && !archived;
  const isOwner = workspace.viewerRole === 'Owner';
  const isAccountant = !isOwner;

  // Los paneles guardan el CUIT; el mes sale siempre de los datos frescos de la página.
  const [upload, setUpload] = useState<{
    taxEntityId: string;
    preset: TaxDocumentUploadPreset;
    open: boolean;
  } | null>(null);
  const [expectedFor, setExpectedFor] = useState<{ taxEntityId: string; open: boolean } | null>(
    null
  );

  const list = (taxEntities ?? []).filter((t) => months[t.id]);
  const several = list.length > 1;
  const single = list.length === 1 ? list[0] : null;
  const anyMonth = list.length > 0 ? months[list[0].id] : null;
  const lotNames = Object.fromEntries(dashboard.lots.map((lot) => [lot.id, lot.name]));

  const goToMonth = (month: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (anyMonth && month === anyMonth.currentMonth) params.delete('month');
    else params.set('month', month);
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  const findTaxEntity = (id: string | undefined) => list.find((t) => t.id === id) ?? null;
  const uploadEntity = findTaxEntity(upload?.taxEntityId);
  const expectedEntity = findTaxEntity(expectedFor?.taxEntityId);

  let content: ReactNode;
  if (taxEntities === null) {
    content = (
      <Card>
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <MdOutlineLock aria-hidden />
            </EmptyMedia>
            <EmptyTitle>Los documentos fiscales son privados</EmptyTitle>
            <EmptyDescription>Los ven solo el productor y el contador del equipo.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      </Card>
    );
  } else if (taxEntities.length === 0) {
    content = (
      <Card>
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <MdOutlineDescription aria-hidden />
            </EmptyMedia>
            <EmptyTitle>Primero hay que cargar el CUIT del campo</EmptyTitle>
            <EmptyDescription>
              Los documentos del mes van con el CUIT con el que se factura. Cargalo en Datos
              fiscales.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="outline" asChild>
              <Link href={farmSectionRoute(workspace.farmId, 'taxData')}>Ir a Datos fiscales</Link>
            </Button>
          </EmptyContent>
        </Empty>
      </Card>
    );
  } else if (!anyMonth) {
    content = (
      <Card>
        <p className="text-body-sm text-muted-foreground p-4">
          No pudimos traer los documentos. Probá de nuevo en unos minutos.
        </p>
      </Card>
    );
  } else {
    const atCurrent = anyMonth.month >= anyMonth.currentMonth;
    content = (
      <div className="flex flex-col gap-4">
        <div role="group" aria-label="Mes" className="flex items-center gap-1">
          <IconButton
            type="button"
            variant="outline"
            aria-label="Mes anterior"
            onClick={() => goToMonth(shiftTaxMonth(anyMonth.month, -1))}
          >
            <MdChevronLeft aria-hidden />
          </IconButton>
          <strong
            aria-live="polite"
            className="text-body text-foreground min-w-40 text-center font-semibold first-letter:uppercase"
          >
            {taxMonthLabel(anyMonth.month)}
          </strong>
          <IconButton
            type="button"
            variant="outline"
            aria-label="Mes siguiente"
            disabled={atCurrent}
            onClick={() => goToMonth(shiftTaxMonth(anyMonth.month, 1))}
          >
            <MdChevronRight aria-hidden />
          </IconButton>
        </div>

        {list.map((taxEntity) => (
          <MonthSection
            key={taxEntity.id}
            farmId={workspace.farmId}
            taxEntity={taxEntity}
            month={months[taxEntity.id]}
            lotNames={lotNames}
            canEdit={canEdit}
            isAccountant={isAccountant}
            isOwner={isOwner}
            several={several}
            onUpload={(preset) => setUpload({ taxEntityId: taxEntity.id, preset, open: true })}
            onEditExpected={() => setExpectedFor({ taxEntityId: taxEntity.id, open: true })}
          />
        ))}
      </div>
    );
  }

  return (
    <FarmWorkspaceFrame
      workspace={workspace}
      campaigns={dashboard.campaigns}
      selectedCampaignId={dashboard.selectedCampaignId}
      section="taxDocuments"
      toolbar={toolbar}
      primaryAction={
        canEdit && single && months[single.id]?.close.status !== 'Closed'
          ? {
              label: 'Subir documento',
              icon: <MdOutlineFileUpload data-icon="inline-start" size={18} aria-hidden />,
              onClick: () =>
                setUpload({ taxEntityId: single.id, preset: DEFAULT_PRESET, open: true }),
            }
          : undefined
      }
    >
      {content}

      {canEdit && (
        <TaxDocumentUploadDrawer
          open={upload?.open ?? false}
          farmId={workspace.farmId}
          taxEntity={uploadEntity}
          month={uploadEntity ? months[uploadEntity.id] : null}
          lots={dashboard.lots}
          preset={upload?.preset ?? DEFAULT_PRESET}
          onClose={() => setUpload((current) => current && { ...current, open: false })}
          onSaved={(name) => {
            setUpload((current) => current && { ...current, open: false });
            toast.success('Subiste el documento', { description: name });
            router.refresh();
          }}
        />
      )}

      {canEdit && (
        <TaxExpectedDocumentsDrawer
          open={expectedFor?.open ?? false}
          farmId={workspace.farmId}
          taxEntity={expectedEntity}
          month={expectedEntity ? months[expectedEntity.id] : null}
          onClose={() => setExpectedFor((current) => current && { ...current, open: false })}
        />
      )}
    </FarmWorkspaceFrame>
  );
}

'use client';

import { useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { MdAdd, MdOutlineAccountBalance, MdOutlineEdit, MdOutlineLock } from 'react-icons/md';
import type { FarmDashboard } from '@/core/models/farm-dashboard.model';
import type { TaxDeadline, TaxDeadlineTemplate } from '@/core/models/tax-deadline.model';
import {
  TAX_ENTITY_TYPE_LABEL,
  TAX_LIGHT_LABEL,
  VAT_CONDITION_LABEL,
  type FarmTaxEntity,
  type TaxStatusRecord,
} from '@/core/models/tax-entity.model';
import { Badge } from '@/ui/components/Badge';
import { Button } from '@/ui/components/Button';
import { Card } from '@/ui/components/Card';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/ui/components/Empty';
import IconContainer from '@/ui/components/IconContainer';
import { toast } from '@/ui/components/Toaster';
import FarmWorkspaceFrame from '../workspace/FarmWorkspaceFrame';
import TaxDeadlineDrawer from './TaxDeadlineDrawer';
import TaxDeadlinesCard from './TaxDeadlinesCard';
import TaxEntityDrawer from './TaxEntityDrawer';
import TaxStatusCard from './TaxStatusCard';
import TaxStatusDrawer from './TaxStatusDrawer';
import TaxStatusHistory from './TaxStatusHistory';

interface FarmTaxDataScreenProps {
  dashboard: FarmDashboard;
  /** Los CUIT del campo; `null` si quien mira no es el productor ni el contador (el backend respondió 403). */
  taxEntities: FarmTaxEntity[] | null;
  /** Las consultas del estado fiscal de cada CUIT, por id; las que no llegaron no vienen. */
  histories: Record<string, TaxStatusRecord[]>;
  /** Los vencimientos y lo que se repite de cada CUIT, por id; los que no llegaron no vienen. */
  deadlines: Record<string, { deadlines: TaxDeadline[]; templates: TaxDeadlineTemplate[] }>;
  toolbar?: ReactNode;
}

/** Un CUIT del campo con sus datos fiscales, en una card. */
function TaxEntityCard({
  taxEntity,
  showShare,
  action,
}: {
  taxEntity: FarmTaxEntity;
  showShare: boolean;
  action?: ReactNode;
}) {
  const titleId = `tax-entity-${taxEntity.id}`;
  return (
    <Card role="region" aria-labelledby={titleId} className="flex flex-col">
      <div className="border-border flex items-center gap-3 border-b p-4">
        <IconContainer tone="brand">
          <MdOutlineAccountBalance size={20} />
        </IconContainer>
        <div className="min-w-0 flex-1">
          <h2 id={titleId} className="text-body text-foreground font-semibold">
            CUIT del campo
          </h2>
          <p className="text-body-sm text-muted-foreground">
            El CUIT con el que se factura lo que produce este campo. Lo ven solo el productor y el
            contador.
          </p>
        </div>
        {action ?? (
          <Badge variant="outline" className="max-sm:hidden">
            <MdOutlineLock aria-hidden />
            Privado
          </Badge>
        )}
      </div>
      <dl className="grid gap-x-6 gap-y-4 p-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="flex flex-col gap-1">
          <dt className="text-body-sm text-muted-foreground">CUIT</dt>
          <dd className="text-foreground font-mono font-medium">{taxEntity.formattedCuit}</dd>
        </div>
        <div className="flex flex-col gap-1">
          <dt className="text-body-sm text-muted-foreground">Razón social</dt>
          <dd className="text-foreground font-medium">{taxEntity.legalName}</dd>
        </div>
        <div className="flex flex-col gap-1">
          <dt className="text-body-sm text-muted-foreground">Tipo de persona</dt>
          <dd className="text-foreground font-medium">{TAX_ENTITY_TYPE_LABEL[taxEntity.type]}</dd>
        </div>
        <div className="flex flex-col gap-1">
          <dt className="text-body-sm text-muted-foreground">Condición frente al IVA</dt>
          <dd className="text-foreground font-medium">
            {VAT_CONDITION_LABEL[taxEntity.vatCondition]}
          </dd>
        </div>
        <div className="flex flex-col gap-1">
          <dt className="text-body-sm text-muted-foreground">Provincia del domicilio fiscal</dt>
          <dd className="text-foreground font-medium">{taxEntity.province ?? 'Sin cargar'}</dd>
        </div>
        <div className="flex flex-col gap-1">
          <dt className="text-body-sm text-muted-foreground">Convenio Multilateral</dt>
          <dd className="text-foreground font-medium">
            {taxEntity.hasMultilateralAgreement ? 'Sí' : 'No'}
          </dd>
        </div>
        {showShare && (
          <div className="flex flex-col gap-1">
            <dt className="text-body-sm text-muted-foreground">Participación en el campo</dt>
            <dd className="text-foreground font-medium tabular-nums">{taxEntity.sharePercent} %</dd>
          </div>
        )}
      </dl>
    </Card>
  );
}

/**
 * Solapa Datos fiscales: el estado fiscal del CUIT con su semáforo (M14.2), sus vencimientos (M14.3), sus datos
 * (M14.1) y el historial de consultas. La ven y la cargan solo el productor dueño y el contador del equipo; con el campo archivado queda en solo
 * lectura. Muestra un CUIT por campo (participación 100 %); si el backend trae varios, cada uno va con sus cards.
 */
export default function FarmTaxDataScreen({
  dashboard,
  taxEntities,
  histories,
  deadlines,
  toolbar,
}: FarmTaxDataScreenProps) {
  const router = useRouter();
  const { workspace } = dashboard;
  const archived = workspace.archivedAt !== null;
  const canEdit = taxEntities !== null && !archived;

  // `undefined`: el panel cerrado; `null`: alta de un CUIT nuevo.
  const [editing, setEditing] = useState<FarmTaxEntity | null | undefined>(undefined);
  // El CUIT queda puesto al cerrar el panel de consulta, para que la animación de salida no quede vacía.
  const [checking, setChecking] = useState<{ taxEntity: FarmTaxEntity; open: boolean } | null>(
    null
  );

  // Panel de vencimiento: el CUIT y la plantilla (`null` = alta) quedan puestos al cerrar, por la animación.
  const [deadlineForm, setDeadlineForm] = useState<{
    taxEntity: FarmTaxEntity;
    template: TaxDeadlineTemplate | null;
    open: boolean;
  } | null>(null);
  const closeDeadlineForm = () =>
    setDeadlineForm((current) => current && { ...current, open: false });

  const list = taxEntities ?? [];
  const several = list.length > 1;
  const single = list.length === 1 ? list[0] : null;

  const saved = (message: string) => {
    setEditing(undefined);
    toast.success(message);
    router.refresh();
  };

  const openCheck = (taxEntity: FarmTaxEntity) => setChecking({ taxEntity, open: true });
  const closeCheck = () => setChecking((current) => current && { ...current, open: false });

  let content: ReactNode;
  if (taxEntities === null) {
    content = (
      <Card>
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <MdOutlineLock aria-hidden />
            </EmptyMedia>
            <EmptyTitle>Los datos fiscales son privados</EmptyTitle>
            <EmptyDescription>Los ven solo el productor y el contador del equipo.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      </Card>
    );
  } else if (list.length === 0) {
    content = (
      <Card>
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <MdOutlineAccountBalance aria-hidden />
            </EmptyMedia>
            <EmptyTitle>
              {workspace.viewerRole === 'Owner'
                ? 'Todavía no cargaste el CUIT de este campo'
                : 'Todavía no se cargó el CUIT de este campo'}
            </EmptyTitle>
            <EmptyDescription>
              {workspace.viewerRole === 'Owner'
                ? `Cargá el CUIT con el que facturás lo que produce ${workspace.name}. Lo ven solo vos y el contador de tu equipo.`
                : `Cargá el CUIT con el que ${workspace.producerName} factura lo que produce ${workspace.name}. Lo ven solo el productor y vos.`}
            </EmptyDescription>
          </EmptyHeader>
          {canEdit && (
            <EmptyContent>
              <Button type="button" onClick={() => setEditing(null)}>
                <MdAdd data-icon="inline-start" size={18} aria-hidden />
                Cargar CUIT
              </Button>
            </EmptyContent>
          )}
        </Empty>
      </Card>
    );
  } else {
    content = (
      <div className="flex flex-col gap-4">
        {list.map((taxEntity) => (
          <div key={taxEntity.id} className="flex flex-col gap-4">
            <TaxStatusCard
              taxEntity={taxEntity}
              action={
                several && canEdit ? (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => openCheck(taxEntity)}
                    aria-label={`Cargar consulta del CUIT ${taxEntity.formattedCuit}`}
                  >
                    <MdAdd data-icon="inline-start" aria-hidden />
                    Cargar consulta
                  </Button>
                ) : undefined
              }
            />
            <TaxDeadlinesCard
              farmId={workspace.farmId}
              taxEntity={taxEntity}
              data={deadlines[taxEntity.id] ?? null}
              canEdit={canEdit}
              isOwner={workspace.viewerRole === 'Owner'}
              onNew={() => setDeadlineForm({ taxEntity, template: null, open: true })}
              onEdit={(template) => setDeadlineForm({ taxEntity, template, open: true })}
            />
            <TaxEntityCard
              taxEntity={taxEntity}
              showShare={several}
              action={
                several && canEdit ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setEditing(taxEntity)}
                    aria-label={`Editar el CUIT ${taxEntity.formattedCuit}`}
                  >
                    <MdOutlineEdit data-icon="inline-start" aria-hidden />
                    Editar
                  </Button>
                ) : undefined
              }
            />
            <TaxStatusHistory taxEntityId={taxEntity.id} history={histories[taxEntity.id] ?? []} />
          </div>
        ))}
      </div>
    );
  }

  return (
    <FarmWorkspaceFrame
      workspace={workspace}
      campaigns={dashboard.campaigns}
      selectedCampaignId={dashboard.selectedCampaignId}
      section="taxData"
      toolbar={toolbar}
      primaryAction={
        canEdit && single
          ? {
              label: 'Cargar consulta',
              icon: <MdAdd data-icon="inline-start" size={18} aria-hidden />,
              onClick: () => openCheck(single),
            }
          : undefined
      }
      secondaryAction={
        canEdit && single
          ? {
              label: 'Editar datos fiscales',
              icon: <MdOutlineEdit data-icon="inline-start" size={18} aria-hidden />,
              onClick: () => setEditing(single),
            }
          : undefined
      }
    >
      {content}

      {canEdit && (
        <TaxEntityDrawer
          open={editing !== undefined}
          farmId={workspace.farmId}
          producerName={workspace.producerName}
          taxEntity={editing ?? null}
          onClose={() => setEditing(undefined)}
          onSaved={saved}
        />
      )}

      {canEdit && (
        <TaxDeadlineDrawer
          open={deadlineForm?.open ?? false}
          farmId={workspace.farmId}
          taxEntity={deadlineForm?.taxEntity ?? null}
          template={deadlineForm?.template ?? null}
          onClose={closeDeadlineForm}
          onSaved={(message) => {
            closeDeadlineForm();
            toast.success(message);
            router.refresh();
          }}
        />
      )}

      {canEdit && (
        <TaxStatusDrawer
          open={checking?.open ?? false}
          farmId={workspace.farmId}
          taxEntity={checking?.taxEntity ?? null}
          onClose={closeCheck}
          onSaved={(status) => {
            closeCheck();
            toast.success('Guardaste la consulta', {
              description: `El CUIT queda ${TAX_LIGHT_LABEL[status.light].toLowerCase()}.`,
            });
            router.refresh();
          }}
        />
      )}
    </FarmWorkspaceFrame>
  );
}

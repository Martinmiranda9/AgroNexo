'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { MdAdd, MdOutlineEdit, MdOutlineEventNote } from 'react-icons/md';
import { changeTaxDeadlineStatusAction } from '@/core/actions/tax-deadlines.action';
import {
  TAX_DEADLINE_GROUP_TITLE,
  groupTaxDeadlines,
  taxDeadlineGroup,
  taxDeadlineName,
  taxDeadlineRuleLabel,
  taxDeadlineWhenLabel,
  type TaxDeadline,
  type TaxDeadlineStatus,
  type TaxDeadlineTemplate,
} from '@/core/models/tax-deadline.model';
import type { FarmTaxEntity } from '@/core/models/tax-entity.model';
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
import {
  TAX_DEADLINE_BADGE,
  taxDeadlinePillLabel,
  taxDeadlineShortDate,
  taxDeadlineWeekday,
} from '../../lib/tax-view';
import { failureCopy } from '../dashboard/FormDrawer';

interface TaxDeadlinesCardProps {
  farmId: string;
  taxEntity: FarmTaxEntity;
  /** `null` si no se pudieron traer: la tarjeta lo dice y el resto de la solapa se ve igual. */
  data: { deadlines: TaxDeadline[]; templates: TaxDeadlineTemplate[] } | null;
  /** Productor o contador con el campo activo. */
  canEdit: boolean;
  /** Quien mira es el productor dueño (cambia el texto del vacío). */
  isOwner: boolean;
  onNew: () => void;
  onEdit: (template: TaxDeadlineTemplate) => void;
}

const STATUS_SAVED: Record<TaxDeadlineStatus, string> = {
  Pending: 'Volvió a pendiente',
  Filed: 'Lo marcaste como presentado',
  Paid: 'Lo marcaste como pagado',
};

/**
 * Vencimientos de un CUIT (M14.3): de este mes a los próximos 90 días, agrupados en vencidos, por vencer, próximos y
 * presentados o pagados, y debajo lo que se repite. Desde cada fila se marca presentado o pagado.
 */
export default function TaxDeadlinesCard({
  farmId,
  taxEntity,
  data,
  canEdit,
  isOwner,
  onNew,
  onEdit,
}: TaxDeadlinesCardProps) {
  const router = useRouter();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const titleId = `tax-deadlines-${taxEntity.id}`;
  const deadlines = data?.deadlines ?? [];
  const templates = data?.templates ?? [];
  const overdue = deadlines.filter((d) => taxDeadlineGroup(d) === 'overdue').length;
  const dueSoon = deadlines.filter((d) => taxDeadlineGroup(d) === 'dueSoon').length;

  const changeStatus = async (deadline: TaxDeadline, status: TaxDeadlineStatus) => {
    setPendingId(deadline.id);
    const outcome = await changeTaxDeadlineStatusAction(farmId, taxEntity.id, deadline.id, status);
    setPendingId(null);
    if (outcome.status === 'ok') {
      toast.success(STATUS_SAVED[status], { description: taxDeadlineName(deadline) });
      router.refresh();
    } else {
      toast.error(failureCopy(outcome));
    }
  };

  const newButton = canEdit && (
    <Button
      type="button"
      variant="outline"
      onClick={onNew}
      aria-label={`Nuevo vencimiento del CUIT ${taxEntity.formattedCuit}`}
    >
      <MdAdd data-icon="inline-start" size={18} aria-hidden />
      Nuevo vencimiento
    </Button>
  );

  return (
    <div className="flex flex-col gap-4">
      <Card role="region" aria-labelledby={titleId} className="flex flex-col">
        <div className="border-border flex flex-wrap items-center gap-3 border-b p-4">
          <IconContainer tone="brand">
            <MdOutlineEventNote size={20} />
          </IconContainer>
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="text-body text-foreground font-semibold">
              Vencimientos
            </h2>
            <p className="text-body-sm text-muted-foreground">
              De este mes a los próximos 90 días. Se marcan como presentados o pagados.
            </p>
          </div>
          {(overdue > 0 || dueSoon > 0) && (
            <div className="flex flex-wrap gap-2" aria-label="Resumen de vencimientos">
              {overdue > 0 && (
                <Badge variant="destructive">
                  {overdue} {overdue === 1 ? 'vencido' : 'vencidos'}
                </Badge>
              )}
              {dueSoon > 0 && <Badge variant="warning">{dueSoon} por vencer</Badge>}
            </div>
          )}
          {deadlines.length > 0 && newButton}
        </div>

        {data === null ? (
          <p className="text-body-sm text-muted-foreground p-4">
            No pudimos traer los vencimientos. Probá de nuevo en unos minutos.
          </p>
        ) : deadlines.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <MdOutlineEventNote aria-hidden />
              </EmptyMedia>
              <EmptyTitle>
                {templates.length === 0
                  ? 'Todavía no hay vencimientos cargados'
                  : 'No hay vencimientos en los próximos 90 días'}
              </EmptyTitle>
              <EmptyDescription>
                {templates.length > 0
                  ? 'Lo que se repite está cargado abajo; los vencimientos aparecen cuando se acercan.'
                  : isOwner
                    ? 'Cargá el IVA, Ganancias, Ingresos Brutos o lo que venza para este CUIT. Se cargan una vez y se repiten solos; tu contador también puede cargarlos.'
                    : 'Cargá el IVA, Ganancias, Ingresos Brutos o lo que venza para este CUIT. Se cargan una vez y se repiten solos.'}
              </EmptyDescription>
            </EmptyHeader>
            {newButton && <EmptyContent>{newButton}</EmptyContent>}
          </Empty>
        ) : (
          groupTaxDeadlines(deadlines).map(({ group, deadlines: rows }) => {
            const groupId = `${titleId}-${group}`;
            return (
              <section key={group} aria-labelledby={groupId} className="flex flex-col">
                <h3
                  id={groupId}
                  className="text-caption text-muted-foreground px-4 pt-4 pb-2 font-semibold tracking-wide uppercase"
                >
                  {TAX_DEADLINE_GROUP_TITLE[group]}{' '}
                  <span className="font-medium tabular-nums">· {rows.length}</span>
                </h3>
                <ul>
                  {rows.map((deadline) => {
                    const name = taxDeadlineName(deadline);
                    const busy = pendingId === deadline.id;
                    return (
                      <li
                        key={deadline.id}
                        className="border-border grid grid-cols-[3.5rem_minmax(0,1fr)] items-center gap-x-4 gap-y-2 border-t px-4 py-3 sm:grid-cols-[4.5rem_minmax(0,1fr)_auto]"
                      >
                        <span className="flex flex-col leading-tight tabular-nums">
                          <strong className="text-foreground text-lg font-semibold">
                            {taxDeadlineShortDate(deadline.dueOn)}
                          </strong>
                          <span className="text-caption text-muted-foreground">
                            {taxDeadlineWeekday(deadline.dueOn)}
                          </span>
                        </span>
                        <span className="flex min-w-0 flex-col">
                          <strong className="text-body text-foreground font-semibold">
                            {name}
                          </strong>
                          <span className="text-body-sm text-muted-foreground">
                            {taxDeadlineWhenLabel(deadline)}
                          </span>
                        </span>
                        <span className="col-span-2 flex flex-wrap items-center gap-2 sm:col-span-1 sm:justify-end">
                          <Badge variant={TAX_DEADLINE_BADGE[group]}>
                            {taxDeadlinePillLabel(deadline)}
                          </Badge>
                          {canEdit &&
                            (deadline.status === 'Pending' ? (
                              <>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  disabled={busy}
                                  onClick={() => void changeStatus(deadline, 'Filed')}
                                  aria-label={`Marcar ${name} del ${taxDeadlineShortDate(deadline.dueOn)} como presentado`}
                                >
                                  Presentado
                                </Button>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  disabled={busy}
                                  onClick={() => void changeStatus(deadline, 'Paid')}
                                  aria-label={`Marcar ${name} del ${taxDeadlineShortDate(deadline.dueOn)} como pagado`}
                                >
                                  Pagado
                                </Button>
                              </>
                            ) : (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                disabled={busy}
                                onClick={() => void changeStatus(deadline, 'Pending')}
                                aria-label={`Volver ${name} del ${taxDeadlineShortDate(deadline.dueOn)} a pendiente`}
                              >
                                Volver a pendiente
                              </Button>
                            ))}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })
        )}
      </Card>

      {templates.length > 0 && (
        <Card role="region" aria-labelledby={`${titleId}-templates`} className="flex flex-col">
          <div className="p-4">
            <h2 id={`${titleId}-templates`} className="text-body text-foreground font-semibold">
              Se repiten
            </h2>
            <p className="text-body-sm text-muted-foreground">
              Lo que se cargó una vez. Si corregís uno, se rehacen los pendientes de hoy en
              adelante; lo presentado y lo pagado queda.
            </p>
          </div>
          <ul>
            {templates.map((template) => (
              <li
                key={template.id}
                className="border-border flex items-center gap-3 border-t px-4 py-3"
              >
                <span className="flex min-w-0 flex-1 flex-col">
                  <strong className="text-body text-foreground font-semibold">
                    {taxDeadlineName(template)}
                  </strong>
                  <span className="text-body-sm text-muted-foreground">
                    {taxDeadlineRuleLabel(template)}
                  </span>
                </span>
                {canEdit && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => onEdit(template)}
                    aria-label={`Editar ${taxDeadlineName(template)}`}
                  >
                    <MdOutlineEdit data-icon="inline-start" aria-hidden />
                    Editar
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

import type { ReactNode } from 'react';
import { MdOutlineShield, MdOutlineWarningAmber } from 'react-icons/md';
import {
  RENSPA_STATUS_LABEL,
  SISA_STATUS_LABEL,
  TAX_ALERT_REASON_TEXT,
  TAX_LIGHT_LABEL,
  type FarmTaxEntity,
} from '@/core/models/tax-entity.model';
import { Alert, AlertDescription } from '@/ui/components/Alert';
import { Badge, BadgeDot } from '@/ui/components/Badge';
import { Card } from '@/ui/components/Card';
import IconContainer from '@/ui/components/IconContainer';
import { TAX_LIGHT_BADGE, checkedOnLabel, recordedByLabel } from '../../lib/tax-view';

interface TaxStatusCardProps {
  taxEntity: FarmTaxEntity;
  /** "Cargar consulta" cuando el campo tiene varios CUIT (con uno solo, va arriba como acción principal). */
  action?: ReactNode;
}

/**
 * Estado fiscal de un CUIT según la última consulta cargada: el semáforo en pill, el SISA, el RENSPA, el domicilio
 * electrónico y la fecha, y qué hay que revisar cuando no está en verde.
 */
export default function TaxStatusCard({ taxEntity, action }: TaxStatusCardProps) {
  const { status } = taxEntity;
  const latest = status.latest;
  const titleId = `tax-status-${taxEntity.id}`;

  return (
    <Card role="region" aria-labelledby={titleId} className="flex flex-col">
      <div className="border-border flex flex-wrap items-center gap-3 border-b p-4">
        <IconContainer tone="brand">
          <MdOutlineShield size={20} />
        </IconContainer>
        <div className="min-w-0 flex-1">
          <h2 id={titleId} className="text-body text-foreground font-semibold">
            Estado fiscal · CUIT {taxEntity.formattedCuit}
          </h2>
          <p className="text-body-sm text-muted-foreground">
            SISA, RENSPA y domicilio electrónico, según la última consulta cargada.
          </p>
        </div>
        <Badge variant={TAX_LIGHT_BADGE[status.light]}>
          <BadgeDot />
          {TAX_LIGHT_LABEL[status.light]}
        </Badge>
        {action}
      </div>

      <div className="flex flex-col gap-4 p-4">
        {latest && (
          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 lg:grid-cols-4">
            <div className="flex flex-col gap-1">
              <dt className="text-body-sm text-muted-foreground">SISA</dt>
              <dd className="text-foreground font-medium">
                {SISA_STATUS_LABEL[latest.sisaStatus]}
              </dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-body-sm text-muted-foreground">RENSPA</dt>
              <dd className="text-foreground font-medium">
                {RENSPA_STATUS_LABEL[latest.renspaStatus]}
              </dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-body-sm text-muted-foreground">Domicilio fiscal electrónico</dt>
              <dd className="text-foreground font-medium">
                {latest.electronicAddressChecked ? 'Revisado' : 'Sin revisar'}
              </dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-body-sm text-muted-foreground">Consultado el</dt>
              <dd className="text-foreground font-medium tabular-nums">
                {checkedOnLabel(latest.checkedOn, status.daysSinceCheck ?? 0)}
              </dd>
            </div>
          </dl>
        )}

        {status.reasons.length > 0 && (
          <Alert
            variant={status.light === 'Red' ? 'destructive' : 'warning'}
            role="status"
            aria-label="Qué revisar"
          >
            <MdOutlineWarningAmber aria-hidden />
            <AlertDescription>
              <ul className="flex flex-col gap-1">
                {status.reasons.map((reason) => (
                  <li key={reason}>{TAX_ALERT_REASON_TEXT[reason]}</li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
        )}

        <p className="text-body-sm text-muted-foreground">
          {latest
            ? `Cargó la consulta ${recordedByLabel(latest.recordedBy)}.`
            : 'Sin una consulta del SISA y del RENSPA no se sabe cuánto le van a retener ni si puede pedir cartas de porte.'}
        </p>
      </div>
    </Card>
  );
}

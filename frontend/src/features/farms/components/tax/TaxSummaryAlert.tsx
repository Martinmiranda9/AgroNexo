import Link from 'next/link';
import { MdOutlineWarningAmber } from 'react-icons/md';
import {
  TAX_ALERT_REASON_TEXT,
  TAX_LIGHT_LABEL,
  type FarmTaxEntity,
} from '@/core/models/tax-entity.model';
import { farmSectionRoute } from '@/shared/constants/routes';
import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/ui/components/Alert';
import { Button } from '@/ui/components/Button';

interface TaxSummaryAlertProps {
  farmId: string;
  /** El CUIT del campo en peor estado; si está en verde, no se muestra nada. */
  taxEntity: FarmTaxEntity;
  campaignParam?: string | null;
}

/**
 * Aviso del estado fiscal en el Resumen, solo para el productor y el contador: en rojo o naranja, con el motivo más
 * grave y el link a Datos fiscales. En verde no aparece.
 */
export default function TaxSummaryAlert({
  farmId,
  taxEntity,
  campaignParam,
}: TaxSummaryAlertProps) {
  const { status } = taxEntity;
  if (status.light === 'Green') return null;

  const red = status.light === 'Red';
  return (
    <Alert variant={red ? 'destructive' : 'warning'} role={red ? 'alert' : 'status'}>
      <MdOutlineWarningAmber aria-hidden />
      <AlertTitle>
        Estado fiscal {TAX_LIGHT_LABEL[status.light].toLowerCase()} · CUIT {taxEntity.formattedCuit}
      </AlertTitle>
      <AlertDescription>
        {status.reasons[0] ? TAX_ALERT_REASON_TEXT[status.reasons[0]] : null}
        {status.reasons.length > 1 &&
          ` Y ${status.reasons.length - 1} ${status.reasons.length === 2 ? 'motivo más' : 'motivos más'}.`}
      </AlertDescription>
      <AlertAction>
        <Button
          render={<Link href={farmSectionRoute(farmId, 'taxData', campaignParam)} />}
          nativeButton={false}
          variant="outline"
          size="sm"
        >
          Ver datos fiscales
        </Button>
      </AlertAction>
    </Alert>
  );
}

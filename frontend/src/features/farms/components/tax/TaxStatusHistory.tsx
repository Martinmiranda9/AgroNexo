import {
  RENSPA_STATUS_LABEL,
  SISA_STATUS_LABEL,
  type TaxStatusRecord,
} from '@/core/models/tax-entity.model';
import { Card } from '@/ui/components/Card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/ui/components/Table';
import { formatCheckedOn, recordedByLabel } from '../../lib/tax-view';

interface TaxStatusHistoryProps {
  taxEntityId: string;
  history: TaxStatusRecord[];
}

/** Las consultas del estado fiscal del CUIT, la más reciente primero. No se corrigen: un error se tapa con otra. */
export default function TaxStatusHistory({ taxEntityId, history }: TaxStatusHistoryProps) {
  const titleId = `tax-history-${taxEntityId}`;
  if (history.length === 0) return null;

  return (
    <Card role="region" aria-labelledby={titleId} className="flex flex-col gap-3 p-4">
      <div>
        <h2 id={titleId} className="text-body text-foreground font-semibold">
          Historial de consultas
        </h2>
        <p className="text-body-sm text-muted-foreground">
          La más reciente primero. Las consultas no se corrigen: si hubo un error, cargá una nueva.
        </p>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Consultado el</TableHead>
            <TableHead>SISA</TableHead>
            <TableHead>RENSPA</TableHead>
            <TableHead>Domicilio electrónico</TableHead>
            <TableHead>Cargó</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {history.map((record) => (
            <TableRow key={record.id}>
              <TableCell className="tabular-nums">{formatCheckedOn(record.checkedOn)}</TableCell>
              <TableCell>{SISA_STATUS_LABEL[record.sisaStatus]}</TableCell>
              <TableCell>{RENSPA_STATUS_LABEL[record.renspaStatus]}</TableCell>
              <TableCell>{record.electronicAddressChecked ? 'Revisado' : 'Sin revisar'}</TableCell>
              <TableCell>{recordedByLabel(record.recordedBy)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}

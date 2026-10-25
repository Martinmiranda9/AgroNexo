import { MdOutlinePriorityHigh } from 'react-icons/md';
import type { FarmDashboard, Lot } from '@/core/models/farm-dashboard.model';
import { Alert, AlertDescription } from '@/ui/components/Alert';
import { Button } from '@/ui/components/Button';
import { Card } from '@/ui/components/Card';
import { MeterBar, MeterSwatch, type MeterTone } from '@/ui/components/MeterBar';
import { cropLabel, numberLabel } from '../../lib/dashboard-view';

interface CropSurfaceCardProps {
  dashboard: FarmDashboard;
  /** Cargar el cultivo en un lote que no tiene (el productor, con campaña elegida). */
  onAddCrop?: (lot: Lot) => void;
}

/** Del cultivo con más superficie al de menos: de pine a los verdes más claros. */
const CROP_TONES: MeterTone[] = [
  'pine',
  'field-700',
  'field-500',
  'field-300',
  'field-200',
  'field-400',
];

/** "Lote Bajo y Lote Oeste", "Lote A, Lote B y 2 más". */
function namesLabel(lots: Lot[]): string {
  const names = lots.map((lot) => lot.name);
  if (names.length <= 2) return names.join(' y ');
  return `${names.slice(0, 2).join(', ')} y ${names.length - 2} más`;
}

/**
 * Superficie por cultivo de la campaña (el "Where blocked referrals wait" de la referencia Careflow): una barra con
 * un tramo por cultivo sobre las hectáreas en lotes, la leyenda con las hectáreas de cada uno y, si hay lotes sin
 * cultivo, el aviso para cargarlos.
 */
export default function CropSurfaceCard({ dashboard, onAddCrop }: CropSurfaceCardProps) {
  const { cropSurfaces, kpis, lots, selectedCampaignId, campaigns } = dashboard;
  const campaign = campaigns.find((c) => c.id === selectedCampaignId) ?? null;
  const crops = [...cropSurfaces].sort((a, b) => b.hectares - a.hectares);
  const withoutCrop = lots.filter(
    (lot) => !lot.crops.some((crop) => crop.campaignId === selectedCampaignId)
  );
  const withoutCropHectares = withoutCrop.reduce((sum, lot) => sum + lot.hectares, 0);
  const segments = [
    ...crops.map((crop, index) => ({
      value: crop.hectares,
      tone: CROP_TONES[index % CROP_TONES.length],
    })),
    { value: withoutCropHectares, tone: 'muted' as const },
  ];

  return (
    <Card className="flex min-w-0 flex-col gap-3 p-4">
      <div>
        <h2 className="text-body text-foreground font-semibold">Superficie por cultivo</h2>
        <p className="text-caption text-muted-foreground mt-0.5 tabular-nums">
          {numberLabel(kpis.lotHectares)} ha en lotes
          {campaign && ` · ${campaign.name}`}
        </p>
      </div>

      {crops.length === 0 ? (
        <p className="text-body-sm text-muted-foreground">
          {lots.length === 0
            ? 'Cuando el campo tenga lotes con cultivos, acá vas a ver cuánto ocupa cada uno.'
            : 'Cargá cultivos en los lotes para ver cuánto ocupa cada uno.'}
        </p>
      ) : (
        <>
          <MeterBar
            gap
            size="lg"
            segments={segments}
            aria-label={[
              ...crops.map((crop) => `${cropLabel(crop.crop)} ${numberLabel(crop.hectares)} ha`),
              withoutCropHectares > 0 && `sin cultivo ${numberLabel(withoutCropHectares)} ha`,
            ]
              .filter(Boolean)
              .join(', ')}
          />
          <ul className="grid grid-cols-2 gap-x-4 gap-y-2">
            {crops.map((crop, index) => (
              <li key={crop.crop} className="text-body-sm flex items-center gap-2">
                <MeterSwatch tone={CROP_TONES[index % CROP_TONES.length]} />
                <span className="text-foreground flex-1 truncate">{cropLabel(crop.crop)}</span>
                <span className="text-foreground font-semibold tabular-nums">
                  {numberLabel(crop.hectares)}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      {withoutCrop.length > 0 && campaign && (
        <Alert variant="warning" className="mt-auto py-2.5">
          <MdOutlinePriorityHigh aria-hidden />
          <AlertDescription>
            <span className="text-foreground font-semibold tabular-nums">
              {numberLabel(withoutCropHectares)} ha
            </span>{' '}
            sin cultivo: {namesLabel(withoutCrop)}.{' '}
            {onAddCrop && (
              <Button
                type="button"
                variant="link"
                size="xs"
                className="h-auto px-0 font-semibold"
                onClick={() => onAddCrop(withoutCrop[0])}
              >
                Cargar
              </Button>
            )}
          </AlertDescription>
        </Alert>
      )}
    </Card>
  );
}

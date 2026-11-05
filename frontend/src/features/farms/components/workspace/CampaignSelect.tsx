'use client';

import { MdAdd, MdKeyboardArrowDown } from 'react-icons/md';
import type { Campaign } from '@/core/models/farm-dashboard.model';
import { Button } from '@/ui/components/Button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/ui/components/DropdownMenu';
import { Spinner } from '@/ui/components/Spinner';

interface CampaignSelectProps {
  campaigns: Campaign[];
  selectedCampaignId: string | null;
  onSelect: (campaignId: string) => void;
  /** Mientras llega la solapa con la campaña nueva. */
  pending?: boolean;
  /** Solo el productor dueño, con el campo sin archivar. */
  onNewCampaign?: () => void;
}

/**
 * Selector de campaña del marco del campo, pegado al nombre: filtra lo que muestran todas las solapas. La elegida se
 * anuncia como seleccionada (grupo de opción única). Sin campañas explica para qué sirven y, si quien mira puede,
 * ofrece crear la primera.
 */
export default function CampaignSelect({
  campaigns,
  selectedCampaignId,
  onSelect,
  pending = false,
  onNewCampaign,
}: CampaignSelectProps) {
  const selected = campaigns.find((c) => c.id === selectedCampaignId) ?? null;

  return (
    <DropdownMenu>
      {/* `data-slot="button"`: el trigger pisa el del Button y se perdería la escala de alturas del kit. */}
      <DropdownMenuTrigger
        data-slot="button"
        disabled={pending}
        render={<Button variant="outline" className="max-sm:min-h-11 max-sm:w-full" />}
      >
        <span className="text-muted-foreground">Campaña</span>
        <span className="font-semibold tabular-nums">{selected?.name ?? 'Sin campaña'}</span>
        {pending ? (
          <Spinner data-icon="inline-end" aria-hidden role={undefined} aria-label={undefined} />
        ) : (
          <MdKeyboardArrowDown data-icon="inline-end" aria-hidden />
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="max-h-80 min-w-60">
        {campaigns.length > 0 ? (
          <DropdownMenuGroup>
            <DropdownMenuLabel>Campañas</DropdownMenuLabel>
            <DropdownMenuRadioGroup
              value={selectedCampaignId ?? ''}
              onValueChange={(value) => onSelect(String(value))}
            >
              {campaigns.map((campaign) => (
                <DropdownMenuRadioItem
                  key={campaign.id}
                  value={campaign.id}
                  className="tabular-nums"
                >
                  {campaign.name}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuGroup>
        ) : (
          <DropdownMenuGroup>
            <DropdownMenuLabel className="max-w-64 text-sm font-normal">
              Todavía no hay campañas. Con una campaña se cargan el plan, las órdenes y el avance de
              siembra.
            </DropdownMenuLabel>
          </DropdownMenuGroup>
        )}
        {onNewCampaign && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={onNewCampaign}>
              <MdAdd aria-hidden />
              Nueva campaña
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

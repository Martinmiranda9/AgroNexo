'use client';

import type { ReactNode } from 'react';
import { MdOutlineEdit, MdOutlineLocationOn } from 'react-icons/md';
import type { SearchLocation } from '@/core/models/match.model';
import { cropLabel } from '@/shared/constants/need-labels';
import { cn } from '@/shared/utils/cn';
import { Button } from '@/ui/components/Button';
import { NEED_TOPICS, ROLE_LABEL } from '../config/catalog';
import type { NeedInterpretation } from '../lib/interpret-need';

interface NeedSummaryProps {
  need: NeedInterpretation;
  /** Dónde se busca: el lugar de registro del productor o el que nombró en el pedido. */
  location: SearchLocation;
  /** El lugar vino de lo que escribió y no de su registro. */
  fromPrompt: boolean;
  /** Lugar que nombró y no se pudo ubicar: se buscó cerca de su campo. */
  unresolvedPlace: string | null;
  onEdit: () => void;
}

function Chip({ children, mono = false }: { children: ReactNode; mono?: boolean }) {
  return (
    <li
      className={cn(
        'bg-sage-100 text-foreground inline-flex h-8 items-center gap-1 rounded-full px-3 text-sm [&>svg]:size-4',
        mono && 'font-mono'
      )}
    >
      {children}
    </li>
  );
}

/** Lo que buscó y lo que se entendió, en chips; para corregirlo, "Editar búsqueda". */
export default function NeedSummary({
  need,
  location,
  fromPrompt,
  unresolvedPlace,
  onEdit,
}: NeedSummaryProps) {
  const topics = NEED_TOPICS.filter((topic) => need.topics.includes(topic.id));
  const crops = need.crops.map(cropLabel).filter((label): label is string => label !== null);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="max-w-[72ch] min-w-0">
          <p className="text-muted-foreground text-sm font-semibold">Buscaste</p>
          <p className="text-foreground mt-1 line-clamp-2 text-lg font-medium tracking-[-0.01em]">
            “{need.text}”
          </p>
        </div>
        <Button type="button" variant="outline" className="h-10 px-4 text-sm" onClick={onEdit}>
          <MdOutlineEdit data-icon="inline-start" size={18} aria-hidden />
          Editar búsqueda
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span id="need-understood" className="text-muted-foreground mr-1 text-sm font-semibold">
          Entendimos
        </span>
        <ul aria-labelledby="need-understood" className="m-0 flex list-none flex-wrap gap-2 p-0">
          <Chip>
            <MdOutlineLocationOn aria-hidden />
            {location.label} · {fromPrompt ? 'zona buscada' : 'tu campo'}
          </Chip>
          {need.role && <Chip>{ROLE_LABEL[need.role]}</Chip>}
          {topics.map((topic) => (
            <Chip key={topic.id}>{topic.label}</Chip>
          ))}
          {crops.map((crop) => (
            <Chip key={crop}>{crop}</Chip>
          ))}
          {need.activity && <Chip>{need.activity}</Chip>}
          {need.hectares !== null && <Chip mono>{need.hectares.toLocaleString('es-AR')} ha</Chip>}
          {need.urgency && <Chip>{need.urgency}</Chip>}
        </ul>
      </div>

      {unresolvedPlace && (
        <p className="text-body-sm text-muted-foreground" role="status">
          No encontramos “{unresolvedPlace}” en el mapa. Buscamos cerca de tu campo.
        </p>
      )}
    </div>
  );
}

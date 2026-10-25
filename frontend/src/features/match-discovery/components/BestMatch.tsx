import type { ReactNode } from 'react';
import {
  MdOutlineEventAvailable,
  MdOutlineNearMe,
  MdOutlineVerified,
  MdOutlineVerifiedUser,
  MdOutlineWorkHistory,
} from 'react-icons/md';
import { RecommendationCard, type RecommendationOption } from '@/ui/components/RecommendationCard';
import { roleLabel } from '../config/catalog';
import { fullName, hasCapacity, initialsOf, type ResultView } from '../lib/build-results';

interface BestMatchProps {
  results: ResultView[];
  /** `recommendation.id` del destacado. */
  featuredId: string;
  /** `professionalId` de quienes ya recibieron una solicitud. */
  sentTo: ReadonlySet<string>;
  onFeaturedChange: (recommendationId: string) => void;
  onSelect: (recommendationId: string) => void;
  onRequest: (result: ResultView) => void;
  /** "Ver perfil" del profesional (lo compone la página). */
  renderProfileAction?: (result: ResultView) => ReactNode;
}

/** Quién es, por qué encaja y los datos de confianza, como en la maqueta de la mejor opción. */
function FeaturedBody({ result, onSelect }: { result: ResultView; onSelect: () => void }) {
  const { recommendation: r } = result;
  const available = hasCapacity(r);

  return (
    <div className="flex flex-wrap items-start gap-5">
      <span
        aria-hidden
        className="bg-pine text-sage-50 flex size-16 shrink-0 items-center justify-center rounded-full text-[22px] font-semibold"
      >
        {initialsOf(r)}
      </span>
      <div className="flex min-w-0 flex-[1_1_360px] flex-col gap-2">
        <p className="text-muted-foreground text-sm">
          {roleLabel(r.role)} · {r.specialty}
        </p>
        <h3 className="text-foreground text-[26px] leading-8 font-semibold tracking-[-0.02em]">
          <button
            type="button"
            onClick={onSelect}
            aria-haspopup="dialog"
            className="text-left underline-offset-4 outline-none hover:underline focus-visible:underline"
          >
            {fullName(r)}
          </button>
        </h3>
        <p className="text-sage-800 mt-1 max-w-[62ch] text-base leading-[1.55]">{result.why}</p>
        <ul className="text-sage-800 mt-2 flex flex-wrap gap-x-5 gap-y-2 text-sm [&_svg]:size-[18px] [&_svg]:shrink-0">
          <li className="inline-flex items-center gap-1.5">
            {r.isVerified ? (
              <>
                <MdOutlineVerifiedUser className="text-success-foreground" aria-hidden />
                Matrícula verificada
              </>
            ) : (
              <>
                <MdOutlineVerified className="text-muted-foreground" aria-hidden />
                Matrícula sin verificar
              </>
            )}
          </li>
          <li className="inline-flex items-center gap-1.5">
            <MdOutlineNearMe className="text-muted-foreground" aria-hidden />
            {result.proximity}
          </li>
          <li className="inline-flex items-center gap-1.5">
            <MdOutlineWorkHistory className="text-muted-foreground" aria-hidden />
            <span>
              <span className="font-mono">{r.yearsExperience}</span> años de experiencia
            </span>
          </li>
          <li className="inline-flex items-center gap-1.5">
            <MdOutlineEventAvailable className="text-muted-foreground" aria-hidden />
            {available ? 'Tiene lugar' : 'Sin lugar por ahora'}
          </li>
        </ul>
      </div>
    </div>
  );
}

/**
 * La mejor opción para el campo, arriba de todo: quién es, por qué encaja y "Solicitar match" sin abrir la ficha.
 * "Ver alternativas" sube a otro profesional al lugar del destacado.
 */
export default function BestMatch({
  results,
  featuredId,
  sentTo,
  onFeaturedChange,
  onSelect,
  onRequest,
  renderProfileAction,
}: BestMatchProps) {
  const byId = new Map(results.map((result) => [result.recommendation.id, result]));

  const options: RecommendationOption[] = results.map((result) => {
    const { recommendation: r } = result;
    return {
      key: r.id,
      short: `${fullName(r)} · ${roleLabel(r.role)}`,
      signal: result.fit === 'fits' ? 3 : 2,
      label: result.fit === 'fits' ? 'Encaja muy bien' : 'Podría encajar',
      cta: 'Solicitar match',
      done: sentTo.has(r.professionalId),
      doneLabel: 'Solicitud enviada',
      disabled: !hasCapacity(r),
      body: <FeaturedBody result={result} onSelect={() => onSelect(r.id)} />,
    };
  });

  return (
    <RecommendationCard
      question="La mejor opción para tu campo"
      icon={<MdOutlineVerified aria-hidden />}
      options={options}
      selectedKey={featuredId}
      onSelectedChange={(option) => onFeaturedChange(option.key)}
      onAccept={(option) => {
        const result = byId.get(option.key);
        if (result) onRequest(result);
      }}
      actions={(option) => {
        const result = byId.get(option.key);
        return result ? renderProfileAction?.(result) : null;
      }}
      note="Recién al aceptar ve tu WhatsApp y tu mail."
      alternativesLabel={`Ver alternativas (${results.length - 1})`}
    />
  );
}

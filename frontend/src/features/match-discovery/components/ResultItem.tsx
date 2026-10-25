import { useId } from 'react';
import Link from 'next/link';
import { MdOutlineVerifiedUser } from 'react-icons/md';
import { ROUTES } from '@/shared/constants/routes';
import { cn } from '@/shared/utils/cn';
import { Button } from '@/ui/components/Button';
import { roleLabel } from '../config/catalog';
import { fullName, hasCapacity, type ResultView } from '../lib/build-results';

interface ResultItemProps {
  result: ResultView;
  selected: boolean;
  requested: boolean;
  /** Abre la ficha del profesional. */
  onSelect: () => void;
  /** Abre la solicitud de match sin pasar por la ficha. */
  onRequest: () => void;
}

/**
 * Card de "Otras opciones": profesión y nombre con el encaje a la derecha, el porqué y abajo la matrícula y los años
 * con "Solicitar" (o "Solicitud enviada" y el link a Mis solicitudes). El nombre se estira sobre la card para abrir la
 * ficha; la acción de abajo queda por encima para tocarla aparte.
 */
export default function ResultItem({
  result,
  selected,
  requested,
  onSelect,
  onRequest,
}: ResultItemProps) {
  const { recommendation: r } = result;
  const titleId = useId();
  const name = fullName(r);
  const fits = result.fit === 'fits';

  return (
    <article
      aria-labelledby={titleId}
      className={cn(
        'bg-card has-[button:focus-visible]:ring-ring/40 relative flex h-full flex-col gap-2.5 rounded-2xl border p-[18px] transition-[border-color,box-shadow] hover:[box-shadow:var(--shadow-s)] has-[button:focus-visible]:ring-2',
        selected ? 'border-pine/40' : 'border-border'
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-muted-foreground text-[13px]">{roleLabel(r.role)}</p>
          <h3 id={titleId} className="text-foreground mt-0.5 text-base font-semibold">
            <button
              type="button"
              onClick={onSelect}
              aria-pressed={selected}
              aria-haspopup="dialog"
              className="text-left outline-none after:absolute after:inset-0 after:rounded-[inherit] after:content-['']"
            >
              {name}
            </button>
          </h3>
        </div>
        <span
          className={cn(
            'inline-flex h-6 shrink-0 items-center rounded-full px-2.5 text-xs font-semibold',
            fits ? 'bg-field-100 text-success-foreground' : 'bg-sage-100 text-sage-800'
          )}
        >
          {fits ? 'Encaja bien' : 'Encaja en parte'}
        </span>
      </div>

      <p className="text-sage-800 flex-1 text-sm leading-normal">{result.why}</p>

      <div className="relative z-10 flex items-center justify-between gap-2">
        {requested ? (
          <>
            <span className="text-warning-foreground inline-flex items-center gap-1.5 text-[13px]">
              <span aria-hidden className="bg-warning size-1.5 rounded-full" />
              Solicitud enviada
            </span>
            <Link
              href={ROUTES.matches}
              className="text-primary hover:text-primary-hover text-sm font-semibold"
            >
              Ver en Mis solicitudes
            </Link>
          </>
        ) : (
          <>
            <span className="text-muted-foreground inline-flex items-center gap-1 text-[13px]">
              {r.isVerified && (
                <MdOutlineVerifiedUser size={16} className="text-success-foreground" aria-hidden />
              )}
              {r.isVerified ? 'Verificado' : 'Sin verificar'} ·{' '}
              <span className="font-mono">{r.yearsExperience}</span> años
            </span>
            {hasCapacity(r) ? (
              <Button
                type="button"
                variant="outline"
                className="h-9 px-3.5 text-sm"
                onClick={onRequest}
                aria-label={`Solicitar match con ${name}`}
              >
                Solicitar
              </Button>
            ) : (
              <span className="text-muted-foreground text-[13px]">Sin lugar por ahora</span>
            )}
          </>
        )}
      </div>
    </article>
  );
}

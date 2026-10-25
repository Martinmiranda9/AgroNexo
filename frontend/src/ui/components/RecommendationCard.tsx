'use client';

import * as React from 'react';
import { MdArrowForward, MdKeyboardArrowDown } from 'react-icons/md';
import { cn } from '@/shared/utils/cn';
import { Button } from './Button';

/*
 * Cashmere RecommendationCard (registro `cashmere/recommendation-card`): la sugerencia principal con un medidor de
 * confianza y sus acciones; "Alternativas" despliega las otras opciones y elegir una la sube a recomendación.
 * AgroNexo: arriba el título con su ícono y el medidor con la etiqueta; en el medio la opción; abajo, separadas por
 * una línea, la acción principal, las secundarias, "Ver alternativas" y una nota a la derecha. La selección se puede
 * controlar desde afuera (`selectedKey`) y cada opción dice si su acción ya se hizo (`done`) o no se puede (`disabled`).
 */

interface RecommendationOption {
  key: string;
  body: React.ReactNode;
  short: string;
  /** Barras encendidas del medidor, de 0 a 3. */
  signal: number;
  label: string;
  cta: string;
  /** La acción principal ya se hizo: el botón queda deshabilitado con `doneLabel`. */
  done?: boolean;
  doneLabel?: string;
  disabled?: boolean;
}

/** Botones de 44 px con texto de 15 px, como el resto de la card. */
const ACTION = 'h-11 px-5 text-[15px]';

function Meter({ signal }: { signal: number }) {
  return (
    <span className="inline-flex items-end gap-[3px]" aria-hidden="true">
      {[0, 1, 2].map((bar) => (
        <span
          key={bar}
          className={cn('w-1 rounded-[2px]', bar < signal ? 'bg-primary' : 'bg-border')}
          style={{ height: 8 + bar * 4 }}
        />
      ))}
    </span>
  );
}

interface RecommendationCardProps extends Omit<React.HTMLAttributes<HTMLElement>, 'onSelect'> {
  question: string;
  /** Ícono delante del título. */
  icon?: React.ReactNode;
  options: RecommendationOption[];
  onAccept?: (option: RecommendationOption) => void;
  /** Opción recomendada; sin esto la card la maneja sola. */
  selectedKey?: string;
  onSelectedChange?: (option: RecommendationOption) => void;
  /** Acciones secundarias de la opción recomendada, entre la principal y "Ver alternativas". */
  actions?: (option: RecommendationOption) => React.ReactNode;
  /** Texto chico a la derecha de las acciones. */
  note?: React.ReactNode;
  alternativesLabel?: string;
  othersLabel?: string;
}

function RecommendationCard({
  question,
  icon,
  options,
  onAccept,
  selectedKey,
  onSelectedChange,
  actions,
  note,
  alternativesLabel = 'Ver alternativas',
  othersLabel = 'Otras opciones',
  className,
  ...props
}: RecommendationCardProps) {
  const [ownKey, setOwnKey] = React.useState(options[0]?.key);
  const [open, setOpen] = React.useState(false);
  const titleId = React.useId();
  const listId = React.useId();

  const activeKey = selectedKey ?? ownKey;
  const active = options.find((o) => o.key === activeKey) ?? options[0];
  if (!active) return null;
  const others = options.filter((o) => o.key !== active.key);

  return (
    <section
      aria-labelledby={titleId}
      className={cn(
        'border-border bg-card flex flex-col gap-5 rounded-[22px] border p-5 [box-shadow:0_2px_6px_color-mix(in_oklch,var(--color-pine)_6%,transparent)] sm:p-7',
        className
      )}
      {...props}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          id={titleId}
          className="text-primary inline-flex items-center gap-1.5 text-sm font-semibold [&>svg]:size-[18px]"
        >
          {icon}
          {question}
        </h2>
        <span
          role="img"
          aria-label={`${active.label}: ${active.signal} de 3`}
          className={cn(
            'inline-flex items-center gap-2 text-[13px] font-semibold',
            active.signal >= 3 ? 'text-success-foreground' : 'text-sage-800'
          )}
        >
          <Meter signal={active.signal} />
          {active.label}
        </span>
      </div>

      <div key={active.key} style={{ animation: 'bui-fade-in 180ms ease-out both' }}>
        {active.body}
      </div>

      <div className="border-border flex flex-wrap items-center gap-3 border-t pt-5 [&_[data-slot=button]]:h-11 [&_[data-slot=button]]:text-[15px]">
        <Button
          type="button"
          className={ACTION}
          disabled={active.done || active.disabled}
          onClick={() => onAccept?.(active)}
        >
          {active.done ? (active.doneLabel ?? active.cta) : active.cta}
          {!active.done && <MdArrowForward data-icon="inline-end" size={18} aria-hidden />}
        </Button>
        {actions?.(active)}
        {others.length > 0 && (
          <Button
            type="button"
            variant="ghost"
            className="h-11 px-4 text-[15px]"
            aria-expanded={open}
            aria-controls={listId}
            onClick={() => setOpen((current) => !current)}
          >
            {alternativesLabel}
            <MdKeyboardArrowDown
              data-icon="inline-end"
              size={18}
              aria-hidden
              className={cn('transition-transform', open && 'rotate-180')}
            />
          </Button>
        )}
        {note && <span className="text-muted-foreground text-[13px] sm:ml-auto">{note}</span>}
      </div>

      {others.length > 0 && (
        <div
          id={listId}
          className="-mt-5 grid transition-[grid-template-rows,opacity,margin] duration-300"
          style={{
            gridTemplateRows: open ? '1fr' : '0fr',
            opacity: open ? 1 : 0,
            marginTop: open ? 0 : undefined,
            transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
          }}
          inert={!open}
        >
          <div className="overflow-hidden">
            <div className="bg-sage-50 rounded-2xl p-2">
              <p className="text-muted-foreground px-2 py-1 text-[13px] font-medium">
                {othersLabel}
              </p>
              {others.map((o) => (
                <button
                  key={o.key}
                  type="button"
                  onClick={() => {
                    if (selectedKey === undefined) setOwnKey(o.key);
                    onSelectedChange?.(o);
                    setOpen(false);
                  }}
                  className="hover:bg-card focus-visible:ring-ring/40 flex min-h-11 w-full items-center gap-3 rounded-xl px-2 text-left transition-colors outline-none focus-visible:ring-2"
                >
                  <Meter signal={o.signal} />
                  <span className="text-foreground min-w-0 flex-1 truncate text-sm font-medium">
                    {o.short}
                  </span>
                  <span className="text-muted-foreground shrink-0 text-[13px]">{o.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
      <style>{`
        @keyframes bui-fade-in { from { opacity: 0; } to { opacity: 1; } }
      `}</style>
    </section>
  );
}

export { RecommendationCard };
export type { RecommendationOption };

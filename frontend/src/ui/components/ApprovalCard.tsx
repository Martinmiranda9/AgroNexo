'use client';

import * as React from 'react';
import { MdArrowForward } from 'react-icons/md';
import { cn } from '@/shared/utils/cn';
import { Button } from './Button';

/*
 * Cashmere ApprovalCard (registro `cashmere/approval-card`): preguntas de a una antes de actuar, con un paginador de
 * puntos y una flecha que avanza y, en la última, termina. AgroNexo: cada opción es una fila con radio (o checkbox)
 * real, la elegida en pine sobre verde muy claro; respuesta libre opcional con su etiqueta; "Omitir" pasa sin
 * responder. Textos en español e íconos Material.
 */

interface ApprovalQuestion {
  q: string;
  type: 'radio' | 'check';
  options: string[];
  /** Respuesta libre debajo de las opciones; `null` la saca. */
  custom?: {
    placeholder: string;
    inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];
  } | null;
}

interface ApprovalCardProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onSubmit'> {
  questions: ApprovalQuestion[];
  /** Respuestas por índice de pregunta: las opciones elegidas y, si la hay, la respuesta libre al final. */
  onSubmit?: (answers: Record<number, string[]>) => void;
  /** Nota debajo de la card según la pregunta que se ve ("Siguiente pregunta: …"). */
  footnote?: (index: number) => React.ReactNode;
}

function ApprovalCard({ questions, onSubmit, footnote, className, ...props }: ApprovalCardProps) {
  const [qi, setQi] = React.useState(0);
  const [answers, setAnswers] = React.useState<Record<number, number[]>>({});
  const [custom, setCustom] = React.useState<Record<number, string>>({});
  const baseId = React.useId();
  const question = questions[qi];
  const last = qi === questions.length - 1;
  const selected = answers[qi] ?? [];
  const hasAnswer = selected.length > 0 || Boolean(custom[qi]?.trim());
  const customField =
    question.custom === undefined ? { placeholder: 'Otra respuesta' } : question.custom;

  const submit = () =>
    onSubmit?.(
      Object.fromEntries(
        questions.map((qu, i) => [
          i,
          [
            ...(answers[i] ?? []).map((idx) => qu.options[idx]),
            ...(custom[i]?.trim() ? [custom[i].trim()] : []),
          ],
        ])
      )
    );

  const advance = () => (last ? submit() : setQi((value) => value + 1));

  const toggle = (index: number) => {
    const current = answers[qi] ?? [];
    const next =
      question.type === 'radio'
        ? [index]
        : current.includes(index)
          ? current.filter((item) => item !== index)
          : [...current, index];
    setAnswers((all) => ({ ...all, [qi]: next }));
    if (question.type === 'radio') setCustom((all) => ({ ...all, [qi]: '' }));
  };

  return (
    <div className={cn('flex w-full flex-col gap-4', className)} {...props}>
      <fieldset
        key={qi}
        className="border-border bg-card m-0 flex min-w-0 flex-col gap-3.5 rounded-[22px] border p-5 [box-shadow:var(--shadow-xs)]"
        style={{ animation: 'bui-fade-up 350ms cubic-bezier(0.23,1,0.32,1) both' }}
      >
        <legend className="text-foreground float-left w-full p-0 text-[17px] font-semibold tracking-[-0.01em]">
          {question.q}
        </legend>

        <div className="flex flex-col gap-2">
          {question.options.map((option, i) => {
            const on = selected.includes(i);
            return (
              <label
                key={option}
                className={cn(
                  'flex min-h-12 cursor-pointer items-center gap-3 rounded-[14px] border px-3.5 text-[15px] transition-colors duration-150',
                  on
                    ? 'border-pine bg-field-50 text-foreground font-medium'
                    : 'border-border text-foreground hover:bg-sage-25'
                )}
              >
                <input
                  type={question.type === 'radio' ? 'radio' : 'checkbox'}
                  name={`${baseId}-${qi}`}
                  checked={on}
                  onChange={() => toggle(i)}
                  className="accent-pine m-0 size-[18px]"
                />
                {option}
              </label>
            );
          })}
        </div>

        {customField && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${baseId}-custom`} className="text-body-sm text-muted-foreground">
              Otra respuesta
            </label>
            <input
              id={`${baseId}-custom`}
              value={custom[qi] ?? ''}
              inputMode={customField.inputMode}
              placeholder={customField.placeholder}
              onChange={(event) => {
                setCustom((all) => ({ ...all, [qi]: event.target.value }));
                if (question.type === 'radio') setAnswers((all) => ({ ...all, [qi]: [] }));
              }}
              onKeyDown={(event) => {
                if (event.key !== 'Enter' || !custom[qi]?.trim()) return;
                event.preventDefault();
                advance();
              }}
              className="border-input-border bg-input text-foreground placeholder:text-muted-foreground focus-visible:ring-ring/40 h-11 rounded-xl border px-3.5 text-base outline-none focus-visible:ring-2 sm:text-[15px]"
            />
          </div>
        )}

        <div className="flex items-center justify-between pt-1">
          <span
            role="img"
            aria-label={`Pregunta ${qi + 1} de ${questions.length}`}
            className="inline-flex gap-1.5"
          >
            {questions.map((_, i) => (
              <span
                key={i}
                className={cn(
                  'box-border size-2.5 rounded-full border-2',
                  i <= qi ? 'border-pine bg-pine' : 'border-sage-300'
                )}
              />
            ))}
          </span>
          <span className="flex items-center gap-2">
            <Button type="button" variant="ghost" onClick={advance}>
              Omitir
            </Button>
            <button
              type="button"
              aria-label={last ? 'Listo' : 'Siguiente pregunta'}
              disabled={!hasAnswer}
              onClick={advance}
              className="bg-primary text-primary-foreground hover:bg-primary-hover focus-visible:ring-ring/40 flex size-10 items-center justify-center rounded-full transition-[background-color,opacity] outline-none focus-visible:ring-2 disabled:opacity-40"
            >
              <MdArrowForward size={20} aria-hidden />
            </button>
          </span>
        </div>
      </fieldset>

      {footnote?.(qi)}

      <style>{`
        @keyframes bui-fade-up { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
        @media (prefers-reduced-motion: reduce) { fieldset { animation: none !important; } }
      `}</style>
    </div>
  );
}

export { ApprovalCard };
export type { ApprovalQuestion };

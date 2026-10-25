import * as React from 'react';
import { MdCheck } from 'react-icons/md';
import { cn } from '@/shared/utils/cn';

/*
 * Cashmere Steps (registro `cashmere/steps`). AgroNexo: íconos Material y, en vertical, el círculo a la izquierda y el
 * texto a la derecha unidos por una línea (en el registro quedaban apilados). Hecho: verde campo con tilde. Actual:
 * borde verde, halo claro y punto. Pendiente: borde gris con el número. Es un `<ol>`; el actual lleva
 * `aria-current="step"`.
 */

export interface Step {
  title: string;
  description?: string;
  icon?: React.ReactNode;
}

export interface StepsProps extends React.HTMLAttributes<HTMLOListElement> {
  steps: Step[];
  currentStep: number;
  orientation?: 'horizontal' | 'vertical';
}

function StepMarker({
  index,
  state,
  icon,
}: {
  index: number;
  state: 'done' | 'current' | 'todo';
  icon?: React.ReactNode;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        'box-border flex size-8 shrink-0 items-center justify-center rounded-full border-2',
        state === 'done' && 'border-primary bg-primary text-primary-foreground',
        state === 'current' && 'border-primary bg-card ring-field-100 ring-4',
        state === 'todo' &&
          'bg-card border-sage-300 text-muted-foreground text-[13px] font-semibold'
      )}
    >
      {state === 'done' ? (
        <MdCheck size={18} />
      ) : state === 'current' ? (
        <span className="bg-primary size-2 rounded-full" />
      ) : (
        (icon ?? index + 1)
      )}
    </span>
  );
}

const Steps = React.forwardRef<HTMLOListElement, StepsProps>(
  ({ className, steps, currentStep, orientation = 'horizontal', ...props }, ref) => (
    <ol
      ref={ref}
      className={cn(
        'm-0 flex list-none p-0',
        orientation === 'horizontal' ? 'flex-row items-start gap-3' : 'flex-col',
        className
      )}
      {...props}
    >
      {steps.map((step, index) => {
        const state = index < currentStep ? 'done' : index === currentStep ? 'current' : 'todo';
        const isLast = index === steps.length - 1;

        if (orientation === 'horizontal') {
          return (
            <li
              key={index}
              aria-current={state === 'current' ? 'step' : undefined}
              className="flex flex-1 flex-col items-start gap-2"
            >
              <StepMarker index={index} state={state} icon={step.icon} />
              <div className="min-w-0">
                <p className="text-foreground text-[15px] font-semibold">{step.title}</p>
                {step.description && (
                  <p className="text-muted-foreground mt-0.5 text-[13px]">{step.description}</p>
                )}
              </div>
            </li>
          );
        }

        return (
          <li
            key={index}
            aria-current={state === 'current' ? 'step' : undefined}
            className="flex gap-3.5"
          >
            <div className="flex flex-col items-center">
              <StepMarker index={index} state={state} icon={step.icon} />
              {!isLast && (
                <span
                  aria-hidden
                  className={cn(
                    'min-h-5 w-0.5 flex-1',
                    state === 'done' ? 'bg-primary' : 'bg-border'
                  )}
                />
              )}
            </div>
            <div className={cn('min-w-0 pt-1', !isLast && 'pb-[18px]')}>
              <p
                className={cn(
                  'text-[15px] leading-5 font-semibold',
                  state === 'todo' ? 'text-sage-800' : 'text-foreground'
                )}
              >
                {step.title}
              </p>
              {step.description && (
                <p className="text-muted-foreground mt-0.5 text-[13px] leading-[18px]">
                  {step.description}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  )
);
Steps.displayName = 'Steps';

export { Steps };

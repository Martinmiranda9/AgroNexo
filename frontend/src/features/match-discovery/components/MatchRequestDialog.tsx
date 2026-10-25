'use client';

import { useState, type CSSProperties } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'motion/react';
import {
  MdArrowForward,
  MdCheck,
  MdClose,
  MdErrorOutline,
  MdKeyboardArrowDown,
  MdOutlineEdit,
  MdOutlineInfo,
  MdOutlineLock,
} from 'react-icons/md';
import type { CreateMatchResult, NeedBrief } from '@/core/models/match.model';
import { ROUTES } from '@/shared/constants/routes';
import { cropLabel, topicLabel } from '@/shared/constants/need-labels';
import { cn } from '@/shared/utils/cn';
import { Alert, AlertDescription } from '@/ui/components/Alert';
import { ApprovalCard, type ApprovalQuestion } from '@/ui/components/ApprovalCard';
import { Button } from '@/ui/components/Button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/ui/components/Collapsible';
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from '@/ui/components/Drawer';
import { Label } from '@/ui/components/Label';
import { initialsOfName } from '@/ui/components/need-brief-card.logic';
import { Steps } from '@/ui/components/Steps';
import { Textarea } from '@/ui/components/Textarea';
import { useNeedBriefDraft } from '../hooks/useNeedBriefDraft';
import { fullName, type ResultView } from '../lib/build-results';
import type { NeedInterpretation } from '../lib/interpret-need';
import {
  applyDetails,
  missingDetails,
  questionsFor,
  timingNote,
  withTimingNote,
  type MissingDetail,
} from '../lib/missing-details';
import {
  SUMMARY_MAX_LENGTH,
  SUMMARY_MIN_LENGTH,
  buildNeedBrief,
  isValidSummary,
} from '../lib/need-brief';

type Failure = Exclude<CreateMatchResult['status'], 'created' | 'conflict'>;

const FAILURE_COPY: Record<Failure, string> = {
  'not-found': 'Este profesional ya no está disponible.',
  invalid: 'El mensaje tiene un problema. Revisalo y probá de nuevo.',
  unauthorized: 'Tu sesión venció. Volvé a ingresar para enviar la solicitud.',
  forbidden: 'Tu cuenta no puede enviar solicitudes de match.',
  unavailable: 'No pudimos enviar la solicitud. Probá de nuevo en unos minutos.',
};

/** `created`: la solicitud salió ahora. `conflict`: ya había una pendiente o activa con esta persona. */
type Sent = 'created' | 'conflict';

/** Las tres franjas del drawer: encabezado fijo, cuerpo con scroll y pie con las acciones siempre a la vista. */
const HEADER =
  'relative flex flex-col gap-1 px-6 pt-6 pb-4 text-left group-data-[swipe-axis=y]/drawer-popup:text-left';
const TITLE = 'pr-12 text-[22px] leading-7 font-semibold tracking-[-0.01em]';
const DESCRIPTION = 'mt-1 text-[15px] leading-snug';
const STEP_LABEL = 'text-muted-foreground text-[13px]';
const BODY = 'flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-6 pb-6';
/** En el celular, la acción principal arriba y a lo ancho; en escritorio, las dos a la derecha. */
const FOOTER =
  'border-border bg-card mt-0 flex-col-reverse gap-2 border-t px-5 pt-3 pb-7 sm:flex-row sm:flex-wrap sm:justify-end sm:px-6 sm:py-4';
/** Botones del pie: 48 px a lo ancho en el celular; 44 px con texto de 15 px en escritorio. */
const ACTION = 'h-12 w-full px-5 text-base sm:h-11 sm:w-auto sm:text-[15px]';
/** El secundario en el celular va sin borde, como un link debajo de la acción principal. */
const SECONDARY = 'max-sm:border-transparent max-sm:bg-transparent max-sm:shadow-none';

/**
 * En escritorio el panel entra desde la derecha como una card flotante (separada del borde, con radio de bisel) y
 * más ancha que el drawer estándar, para que la ficha se lea cómoda.
 */
export const RIGHT_PANEL_STYLE = {
  '--drawer-inset': '0.75rem',
  '--drawer-content-width': 'min(34rem, calc(100vw - 1.5rem))',
} as CSSProperties;

interface MatchRequestDialogProps {
  /** Profesional al que se le pide el match; `null` cierra el panel. */
  result: ResultView | null;
  /** Lo que se entendió del pedido: de acá sale la ficha que recibe el profesional. */
  need: NeedInterpretation | null;
  /** Zona de la búsqueda en texto ("Berrotarán, Córdoba"). */
  placeLabel: string;
  /** Nombre del productor, para la vista previa de la ficha. */
  producerName: string;
  /** Cierra el panel; `sent` indica si la solicitud quedó enviada. */
  onClose: (sent: boolean) => void;
  /** Envía la solicitud con la ficha. */
  onConfirm: (result: ResultView, brief: NeedBrief) => Promise<CreateMatchResult>;
  onSent: (professionalId: string) => void;
  /**
   * `right` en escritorio: panel lateral a pantalla completa de alto.
   * `down` en celular: desde abajo, anidado sobre el drawer de la ficha (al cerrarlo, la ficha sigue debajo).
   */
  side?: 'right' | 'down';
}

function CloseButton() {
  return (
    <DrawerClose
      render={
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="absolute top-4 right-4 size-9 rounded-full"
          aria-label="Cerrar"
        />
      }
    >
      <MdClose size={20} aria-hidden />
    </DrawerClose>
  );
}

/** "¿Cuántas hectáreas son?" → "¿cuántas hectáreas son?", para seguir una frase. */
const lowerQuestion = (q: string) =>
  q.startsWith('¿') ? `¿${q.charAt(1).toLowerCase()}${q.slice(2)}` : q;

const timeOf = (date: Date) =>
  date.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false });

/** Confirmación de envío: check, qué pasa ahora con la solicitud y los dos caminos posibles. */
function SentView({
  result,
  sent,
  sentAt,
  onClose,
}: {
  result: ResultView;
  sent: Sent;
  sentAt: Date;
  onClose: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const { recommendation: r } = result;

  return (
    <>
      <CloseButton />
      <div className={cn(BODY, 'gap-7 px-8 pt-14')}>
        <div className="flex flex-col items-center gap-3.5 text-center">
          <motion.span
            initial={reduceMotion ? false : { scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 380, damping: 22 }}
            className="bg-pine text-sage-50 flex size-16 shrink-0 items-center justify-center rounded-full"
          >
            <MdCheck size={32} aria-hidden />
          </motion.span>
          <DrawerTitle className={cn(TITLE, 'max-w-[22ch] pr-0 text-balance')}>
            {sent === 'created'
              ? `Listo, le enviamos tu solicitud a ${fullName(r)}`
              : `Ya le habías enviado una solicitud a ${fullName(r)}`}
          </DrawerTitle>
          <DrawerDescription className={cn(DESCRIPTION, 'mt-0 max-w-[40ch]')}>
            {sent === 'created'
              ? `Cuando ${r.firstName} responda, lo vas a ver en Mis solicitudes.`
              : 'Sigue esperando respuesta. La podés seguir en Mis solicitudes.'}
          </DrawerDescription>
        </div>

        <div className="border-border shrink-0 rounded-[22px] border p-5">
          <Steps
            aria-label="Estado de la solicitud"
            orientation="vertical"
            currentStep={1}
            steps={[
              {
                title: 'Solicitud enviada',
                description: sent === 'created' ? `Hoy, ${timeOf(sentAt)}` : 'Ya estaba enviada',
              },
              {
                title: `Esperando respuesta de ${r.firstName}`,
                description: 'Puede aceptarla o rechazarla.',
              },
              { title: 'Match activo', description: 'Ven el WhatsApp y el mail del otro.' },
              {
                title: 'Sumar a tu campo',
                description: 'Entra al equipo y ve la sección General.',
              },
            ]}
          />
        </div>
      </div>

      <DrawerFooter className={FOOTER}>
        <Button type="button" variant="outline" className={cn(ACTION, SECONDARY)} onClick={onClose}>
          Seguir buscando
        </Button>
        <Button render={<Link href={ROUTES.matches} />} nativeButton={false} className={ACTION}>
          Ver mis solicitudes
          <MdArrowForward data-icon="inline-end" size={18} aria-hidden />
        </Button>
      </DrawerFooter>
    </>
  );
}

/** Dato de la ficha: etiqueta chica arriba y el valor, o "Sin indicar". */
function BriefFact({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string | null;
  mono?: boolean;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-muted-foreground text-xs">{label}</dt>
      <dd
        className={cn(
          'mt-0.5 text-sm font-medium',
          value ? 'text-foreground' : 'text-muted-foreground',
          value && mono && 'font-mono'
        )}
      >
        {value ?? 'Sin indicar'}
      </dd>
    </div>
  );
}

/** Lo que le llega al profesional: quién pide, el texto, zona, superficie, plazo y los temas. */
function RequestPreview({
  producerName,
  brief,
  when,
  composing,
}: {
  producerName: string;
  brief: NeedBrief;
  /** Para cuándo, ya en texto ("Este mes", "Antes de la siembra"). */
  when: string | null;
  composing: boolean;
}) {
  const tags = [...brief.topics.map(topicLabel), ...brief.crops.map(cropLabel)].filter(
    (label): label is string => label !== null
  );

  return (
    <article
      aria-label="Vista previa de la solicitud"
      className="border-border bg-card flex flex-col gap-3.5 rounded-[22px] border p-5 [box-shadow:var(--shadow-xs)]"
    >
      <div className="flex items-center gap-3">
        <span
          aria-hidden
          className="bg-field-100 text-success-foreground flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold"
        >
          {initialsOfName(producerName)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-foreground truncate text-[15px] font-semibold">{producerName}</p>
          <p className="text-muted-foreground text-[13px]">Productor</p>
        </div>
        <span className="bg-sage-100 text-foreground inline-flex h-6 items-center rounded-full px-2.5 text-xs font-semibold">
          {composing ? 'Redactando…' : 'Vista previa'}
        </span>
      </div>

      <p className="text-sage-800 text-[15px] leading-[1.55] whitespace-pre-line">
        {brief.summary}
      </p>

      <dl className="border-border m-0 grid grid-cols-3 gap-3 border-t pt-3.5">
        <BriefFact label="Zona" value={brief.placeLabel ?? null} />
        <BriefFact
          label="Superficie"
          value={brief.hectares ? `${brief.hectares.toLocaleString('es-AR')} ha` : null}
          mono
        />
        <BriefFact label="Para cuándo" value={when} />
      </dl>

      {tags.length > 0 && (
        <ul aria-label="Temas" className="m-0 flex list-none flex-wrap gap-1.5 p-0">
          {tags.map((tag) => (
            <li
              key={tag}
              className="bg-sage-100 text-foreground inline-flex h-[26px] items-center rounded-full px-2.5 text-[13px]"
            >
              {tag}
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}

function RequestForm({
  result,
  need,
  placeLabel,
  producerName,
  onCancel,
  onConfirm,
  onSent,
  stepLabel,
  onBack,
  note = null,
}: Omit<MatchRequestDialogProps, 'result' | 'onClose' | 'onSent' | 'side'> & {
  result: ResultView;
  onCancel: () => void;
  onSent: (sent: Sent) => void;
  /** Plazo que el backend no guarda como urgencia: se suma al mensaje. */
  note?: string | null;
  /** "Paso 2 de 2 · Revisar" cuando antes hubo que completar datos. */
  stepLabel?: string;
  /** Vuelve a completar los datos; sin esto, el botón secundario cancela. */
  onBack?: () => void;
}) {
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [touched, setTouched] = useState(false);
  const { summary, composing, edit } = useNeedBriefDraft(need, placeLabel);
  const { recommendation: r } = result;

  const brief = need ? buildNeedBrief(need, placeLabel, withTimingNote(summary, note)) : null;
  const canSend = brief !== null && isValidSummary(summary);

  const send = async () => {
    if (!brief || !canSend) return;
    setPending(true);
    setFailure(null);
    const outcome = await onConfirm(result, brief);
    setPending(false);

    if (outcome.status === 'created' || outcome.status === 'conflict') {
      onSent(outcome.status);
      return;
    }
    setFailure(outcome.status);
  };

  let hint = `${summary.trim().length}/${SUMMARY_MAX_LENGTH} caracteres`;
  if (composing) hint = 'Estamos armando el mensaje con lo que contaste…';
  else if (!canSend)
    hint = `Escribí al menos ${SUMMARY_MIN_LENGTH} caracteres para poder enviarla.`;

  const whatNext = [
    `${r.firstName} lee tu solicitud y la acepta o la rechaza.`,
    'Si acepta, los dos ven el WhatsApp y el mail del otro para coordinar.',
    `Cuando quieras, sumás a ${r.firstName} al equipo de tu campo.`,
  ];

  return (
    <>
      <DrawerHeader className={HEADER}>
        {stepLabel && <p className={STEP_LABEL}>{stepLabel}</p>}
        <DrawerTitle className={TITLE}>Solicitar match con {fullName(r)}</DrawerTitle>
        <DrawerDescription className={DESCRIPTION}>
          Esto es lo que le va a llegar a {r.firstName}.
        </DrawerDescription>
        <CloseButton />
      </DrawerHeader>

      <div className={BODY}>
        {brief && need && (
          <RequestPreview
            producerName={producerName}
            brief={brief}
            when={need.urgency ?? note}
            composing={composing}
          />
        )}

        {/* El mensaje ya se ve en la vista previa: el campo para corregirlo se despliega solo si hace falta. */}
        <Collapsible className="-mt-2 flex flex-col gap-3">
          <CollapsibleTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                className="-ml-2.5 h-9 self-start px-2.5 text-sm"
                disabled={pending}
              />
            }
          >
            <MdOutlineEdit data-icon="inline-start" size={18} aria-hidden />
            Editar mensaje
            <MdKeyboardArrowDown
              data-icon="inline-end"
              size={18}
              aria-hidden
              className="transition-transform group-data-panel-open/button:rotate-180"
            />
          </CollapsibleTrigger>
          <CollapsibleContent className="flex flex-col gap-2">
            <Label htmlFor="need-brief-summary">Mensaje para {r.firstName}</Label>
            <Textarea
              id="need-brief-summary"
              value={summary}
              onChange={(event) => {
                setTouched(true);
                edit(event.target.value);
              }}
              maxLength={SUMMARY_MAX_LENGTH}
              rows={5}
              aria-describedby="need-brief-summary-hint"
              aria-invalid={touched && !canSend}
              aria-busy={composing}
              disabled={pending}
            />
            <p
              id="need-brief-summary-hint"
              className="text-caption text-muted-foreground"
              aria-live="polite"
            >
              {hint}
            </p>
          </CollapsibleContent>
        </Collapsible>

        <section aria-labelledby="what-next-title">
          <h3 id="what-next-title" className="text-foreground mb-3 text-[15px] font-semibold">
            Qué pasa después
          </h3>
          <ol className="m-0 flex list-none flex-col gap-3 p-0">
            {whatNext.map((text, index) => (
              <li key={text} className="text-sage-800 flex items-start gap-3 text-sm">
                <span
                  aria-hidden
                  className="bg-field-100 text-success-foreground flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold"
                >
                  {index + 1}
                </span>
                <span className="pt-0.5">{text}</span>
              </li>
            ))}
          </ol>
        </section>

        <p className="text-muted-foreground flex items-start gap-2 text-[13px]">
          <MdOutlineLock size={18} className="shrink-0" aria-hidden />
          {r.firstName} no ve tu teléfono ni tu mail hasta que acepte.
        </p>

        {failure && (
          <Alert variant="destructive" role="alert">
            <MdErrorOutline aria-hidden />
            <AlertDescription>{FAILURE_COPY[failure]}</AlertDescription>
          </Alert>
        )}
      </div>

      <DrawerFooter className={FOOTER}>
        <Button
          type="button"
          variant="outline"
          className={cn(ACTION, SECONDARY)}
          onClick={onBack ?? onCancel}
          disabled={pending}
        >
          {onBack ? 'Atrás' : 'Cancelar'}
        </Button>
        <Button
          type="button"
          className={ACTION}
          onClick={send}
          disabled={!canSend}
          loading={pending}
          loadingText="Enviando solicitud…"
        >
          Enviar solicitud
          <MdArrowForward data-icon="inline-end" size={18} aria-hidden />
        </Button>
      </DrawerFooter>
    </>
  );
}

/** Paso 1: lo que la búsqueda no trajo (para cuándo, cuántas hectáreas), de a una pregunta. */
function CompleteStep({
  result,
  details,
  onCancel,
  onDone,
}: {
  result: ResultView;
  details: MissingDetail[];
  onCancel: () => void;
  /** Respuestas por índice de `details`; vacío si saltó las preguntas. */
  onDone: (answers: Record<number, string[]>) => void;
}) {
  const { recommendation: r } = result;
  const questions: ApprovalQuestion[] = questionsFor(details);

  return (
    <>
      <DrawerHeader className={HEADER}>
        <p className={STEP_LABEL}>Paso 1 de 2 · Completar</p>
        <DrawerTitle className={TITLE}>Solicitar match con {fullName(r)}</DrawerTitle>
        <DrawerDescription className={DESCRIPTION}>
          {details.length === 1 ? 'Falta un dato' : 'Faltan dos datos'} para que {r.firstName} pueda
          responderte con precisión.
        </DrawerDescription>
        <CloseButton />
      </DrawerHeader>

      <div className={BODY}>
        <ApprovalCard
          questions={questions}
          onSubmit={onDone}
          footnote={(index) => (
            <p className="text-muted-foreground flex items-start gap-1.5 text-[13px]">
              <MdOutlineInfo size={16} className="mt-px shrink-0" aria-hidden />
              <span>
                {questions[index + 1] &&
                  `Siguiente pregunta: ${lowerQuestion(questions[index + 1].q)} `}
                Solo preguntamos lo que no estaba en tu búsqueda.
              </span>
            </p>
          )}
        />
      </div>

      <DrawerFooter className={FOOTER}>
        <Button
          type="button"
          variant="outline"
          className={cn(ACTION, SECONDARY)}
          onClick={onCancel}
        >
          Cancelar
        </Button>
        <Button type="button" className={ACTION} onClick={() => onDone({})}>
          Revisar solicitud
          <MdArrowForward data-icon="inline-end" size={18} aria-hidden />
        </Button>
      </DrawerFooter>
    </>
  );
}

/** Completar (si falta algo) y revisar: el estado de los dos pasos vive acá. */
function RequestFlow({
  need,
  ...props
}: Omit<MatchRequestDialogProps, 'result' | 'onClose' | 'onSent' | 'side'> & {
  result: ResultView;
  onCancel: () => void;
  onSent: (sent: Sent) => void;
}) {
  // Qué faltaba al abrir: no cambia aunque el productor lo complete, así "Atrás" vuelve a las mismas preguntas.
  const [details] = useState(() => (need ? missingDetails(need) : []));
  const [step, setStep] = useState<'complete' | 'review'>(details.length ? 'complete' : 'review');
  const [completed, setCompleted] = useState(need);
  const [note, setNote] = useState<string | null>(null);

  if (step === 'complete' && need) {
    return (
      <CompleteStep
        result={props.result}
        details={details}
        onCancel={props.onCancel}
        onDone={(answers) => {
          setCompleted(applyDetails(need, details, answers));
          setNote(timingNote(details, answers));
          setStep('review');
        }}
      />
    );
  }

  return (
    <RequestForm
      {...props}
      need={completed}
      note={note}
      stepLabel={details.length ? 'Paso 2 de 2 · Revisar' : undefined}
      onBack={details.length ? () => setStep('complete') : undefined}
    />
  );
}

/**
 * La solicitud de match en un Drawer: panel lateral en escritorio, hoja inferior en celular. Ocupa la pantalla a
 * propósito: es la decisión importante del flujo y tiene que sentirse firme, no un aviso al pasar.
 */
export default function MatchRequestDialog({
  result,
  need,
  placeLabel,
  producerName,
  onClose,
  onConfirm,
  onSent,
  side = 'right',
}: MatchRequestDialogProps) {
  const [sent, setSent] = useState<{ outcome: Sent; at: Date } | null>(null);
  // Mientras se anima el cierre `result` ya es null: se sigue mostrando el último para que no quede vacío.
  // Al abrirse con otro profesional se vuelve al formulario.
  const [shown, setShown] = useState(result);
  if (result && result !== shown) {
    setShown(result);
    setSent(null);
  }
  const view = result ?? shown;
  const right = side === 'right';

  const close = () => onClose(sent !== null);

  return (
    <Drawer
      open={result !== null}
      onOpenChange={(open) => {
        if (!open) close();
      }}
      swipeDirection={side}
      showSwipeHandle={!right}
    >
      <DrawerContent
        style={right ? RIGHT_PANEL_STYLE : undefined}
        className={cn('bg-card', right ? 'rounded-[28px] border' : 'rounded-t-[28px]')}
      >
        {view &&
          (sent ? (
            <SentView result={view} sent={sent.outcome} sentAt={sent.at} onClose={close} />
          ) : (
            <RequestFlow
              key={view.recommendation.id}
              result={view}
              need={need}
              placeLabel={placeLabel}
              producerName={producerName}
              onCancel={close}
              onConfirm={onConfirm}
              onSent={(outcome) => {
                onSent(view.recommendation.professionalId);
                setSent({ outcome, at: new Date() });
              }}
            />
          ))}
      </DrawerContent>
    </Drawer>
  );
}

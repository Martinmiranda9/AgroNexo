import type { ApprovalQuestion } from '@/ui/components/ApprovalCard';
import type { Urgency } from '../config/catalog';
import type { NeedInterpretation } from './interpret-need';

/** Datos de la ficha que el profesional necesita para responder y que la búsqueda puede no haber traído. */
export type MissingDetail = 'urgency' | 'hectares';

const NO_RUSH = 'Sin apuro';
/** Plazo que el backend no tiene como valor: viaja como una frase en el mensaje. */
const BEFORE_SOWING = 'Antes de la siembra';
const SKIP_HECTARES = 'Prefiero no decirlo';
/** Tope razonable de superficie: más que esto es un error de tipeo. */
const MAX_HECTARES = 1_000_000;

const URGENCY_OPTIONS: Urgency[] = ['Esta semana', 'Este mes'];

const QUESTIONS: Record<MissingDetail, ApprovalQuestion> = {
  urgency: {
    q: '¿Para cuándo lo necesitás?',
    type: 'radio',
    options: ['Esta semana', BEFORE_SOWING, 'Este mes', NO_RUSH],
    custom: { placeholder: 'Por ejemplo: antes del 15 de noviembre' },
  },
  hectares: {
    q: '¿Cuántas hectáreas son?',
    type: 'radio',
    options: [SKIP_HECTARES],
    custom: { placeholder: 'Escribí la cantidad, por ejemplo 300', inputMode: 'numeric' },
  },
};

/** Lo que falta preguntar antes de enviar la solicitud, en el orden en que se pregunta. */
export function missingDetails(need: NeedInterpretation): MissingDetail[] {
  const missing: MissingDetail[] = [];
  if (need.urgency === null) missing.push('urgency');
  if (need.hectares === null) missing.push('hectares');
  return missing;
}

export const questionsFor = (details: MissingDetail[]): ApprovalQuestion[] =>
  details.map((detail) => QUESTIONS[detail]);

/** "1.200", "1200 ha", "300" → número; cualquier otra cosa → `null`. */
export function parseHectares(value: string): number | null {
  const digits = value.replace(/[.\s]/g, '').match(/^\d+/)?.[0];
  if (!digits) return null;
  const hectares = Number(digits);
  return hectares > 0 && hectares <= MAX_HECTARES ? hectares : null;
}

/**
 * Plazo que respondió y que el backend no guarda como urgencia ("Antes de la siembra", "antes del 15 de
 * noviembre"): se muestra en la ficha y se suma al mensaje. `null` si no hay.
 */
export function timingNote(
  details: MissingDetail[],
  answers: Record<number, string[]>
): string | null {
  const answer = answers[details.indexOf('urgency')]?.[0]?.trim();
  if (!answer || answer === NO_RUSH) return null;
  return URGENCY_OPTIONS.some((option) => option === answer) ? null : answer;
}

/** "Productor de Berrotarán…" + "Lo necesita antes de la siembra." */
export function withTimingNote(summary: string, note: string | null): string {
  if (!note) return summary;
  const sentence = `Lo necesita ${note.charAt(0).toLowerCase()}${note.slice(1)}`.replace(/\.$/, '');
  return `${summary.trim()} ${sentence}.`;
}

/** Suma a la necesidad lo que respondió el productor; lo que dejó sin responder queda como estaba. */
export function applyDetails(
  need: NeedInterpretation,
  details: MissingDetail[],
  answers: Record<number, string[]>
): NeedInterpretation {
  const next = { ...need };
  details.forEach((detail, index) => {
    const answer = answers[index]?.[0];
    if (!answer) return;
    if (detail === 'urgency') {
      next.urgency = URGENCY_OPTIONS.find((option) => option === answer) ?? null;
    } else if (answer !== SKIP_HECTARES) {
      next.hectares = parseHectares(answer);
    }
  });
  return next;
}

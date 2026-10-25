'use server';

import { GoogleGenAI } from '@google/genai';
import { getSessionUser } from '@/core/auth/server';
import { createRateLimiter } from '@/shared/utils/rate-limit';
import {
  ABOUT_MAX_LENGTH,
  DRAFT_RESPONSE_SCHEMA,
  DRAFT_SYSTEM_INSTRUCTION,
  draftUserInput,
  toProfileDraft,
  type ProfileDraft,
} from '../lib/profile-draft';

const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
/** El profesional ya escribió su texto y espera el borrador: unos segundos de margen. */
const TIMEOUT_MS = 6000;
const ABOUT_MIN_LENGTH = 20;
const ROLES = ['Agronomist', 'Accountant', 'Lawyer', 'Investor'];

const isRateLimited = createRateLimiter(6);

function warnFallback(reason: string): void {
  if (process.env.NODE_ENV !== 'production') {
    console.warn(`[professional-profile] ${reason}: el profesional completa el perfil a mano.`);
  }
}

/**
 * Arma con Gemini el borrador del perfil (presentación, servicios y cultivos) a partir de lo que el profesional cuenta
 * de su trabajo. Devuelve `null` ante cualquier problema (sin clave, sin sesión, límite, red o respuesta inválida): el
 * formulario sigue funcionando a mano. Una Server Action es un endpoint público: la entrada se acota.
 */
export async function composeProfileDraftAction(
  about: string,
  role: string
): Promise<ProfileDraft | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || typeof about !== 'string' || !ROLES.includes(role)) return null;

  const text = about.trim().slice(0, ABOUT_MAX_LENGTH);
  if (text.length < ABOUT_MIN_LENGTH) return null;

  const user = await getSessionUser();
  if (!user || isRateLimited(user.id)) return null;

  try {
    const client = new GoogleGenAI({ apiKey });
    const interaction = await client.interactions.create(
      {
        model: process.env.GEMINI_MODEL || DEFAULT_MODEL,
        system_instruction: DRAFT_SYSTEM_INSTRUCTION,
        input: draftUserInput(text, role),
        generation_config: { temperature: 0.3 },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: DRAFT_RESPONSE_SCHEMA,
        },
        store: false,
      },
      { timeout_ms: TIMEOUT_MS, retries: { strategy: 'none' } }
    );

    const draft = toProfileDraft(interaction.output_text, role);
    if (!draft) warnFallback('el borrador de la IA no se pudo usar');
    return draft;
  } catch (error) {
    const status = (error as { status?: number })?.status;
    warnFallback(status ? `Gemini respondió ${status}` : 'Gemini no respondió a tiempo');
    return null;
  }
}

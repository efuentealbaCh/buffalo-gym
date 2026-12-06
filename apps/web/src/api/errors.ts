import { errorKey, t } from '../i18n/index.ts';
import { ApiError } from './client.ts';

/** Texto es-CL de un error de la API. Nunca muestra el código ni el mensaje técnico. */
export function apiErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return t('error.INTERNAL');
  if (error.code === 'RATE_LIMITED') {
    const n = error.retryAfter ?? 60;
    const text = t('error.RATE_LIMITED', { n });
    return n === 1 ? text.replace('1 segundos', '1 segundo') : text;
  }
  if (error.code === 'NETWORK' || error.code === 'INVALID_RESPONSE') return t('error.INTERNAL');
  return t(errorKey(error.code));
}

/** Errores por campo de un 400 VALIDATION_FAILED (`details.fieldErrors`). */
export function fieldErrors(error: unknown): Record<string, string[]> {
  if (!(error instanceof ApiError) || error.code !== 'VALIDATION_FAILED') return {};
  const raw = error.details?.fieldErrors;
  return raw && typeof raw === 'object' ? (raw as Record<string, string[]>) : {};
}

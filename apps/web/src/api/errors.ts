import { errorKey, t } from '../i18n/index.ts';
import { ApiError } from './client.ts';

/** Espera legible (es-CL) desde segundos: «45 segundos», «15 minutos», «2 horas». Redondea hacia arriba. */
export function formatWait(seconds: number): string {
  const total = Math.max(1, Math.ceil(seconds));
  const unit = (n: number, one: string, other: string) => `${n} ${n === 1 ? one : other}`;
  if (total < 60) return unit(total, 'segundo', 'segundos');
  const minutes = Math.ceil(total / 60);
  if (minutes < 60) return unit(minutes, 'minuto', 'minutos');
  return unit(Math.ceil(minutes / 60), 'hora', 'horas');
}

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

/** Texto del freno de ingreso con el tiempo real de `Retry-After` (sin él, «unos minutos»). */
export function throttleMessage(error: ApiError): string {
  return t('auth.error.throttle', { n: error.retryAfter === undefined ? 'unos minutos' : formatWait(error.retryAfter) });
}

/** Errores por campo de un 400 VALIDATION_FAILED (`details.fieldErrors`); las claves son la ruta con puntos (`legal.adult`). */
export function fieldErrors(error: unknown): Record<string, string[]> {
  if (!(error instanceof ApiError) || error.code !== 'VALIDATION_FAILED') return {};
  const raw = error.details?.fieldErrors;
  return raw && typeof raw === 'object' ? (raw as Record<string, string[]>) : {};
}

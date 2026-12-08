import { createHash } from 'node:crypto';
import type { Logger } from 'pino';

/** Eventos de seguridad (S-11). Sirven para detectar abuso; nunca llevan claves, tokens ni cuerpos de peticion. */
export type SecurityEvent =
  | 'auth.login_failed'
  | 'auth.login_blocked'
  | 'auth.password_check_failed'
  | 'auth.password_check_blocked'
  | 'auth.password_changed'
  | 'auth.account_deleted'
  | 'admin.member_password_reset'
  | 'admin.user_deactivated'
  | 'admin.user_deleted'
  | 'admin.ownership_transferred';

export interface SecurityFields {
  /** La accion que verifico la clave (`login`, `change_password`, ...). */
  action?: string;
  /** Id de la persona que actua o sufre la accion (uuid, no es secreto). */
  userId?: string;
  targetId?: string;
  /** Huella corta del nombre de usuario: permite correlacionar sin guardar lo que escribio la persona (a veces es la clave). */
  userRef?: string;
  ip?: string | null;
  retryAfterSeconds?: number;
}

/** Huella no reversible a simple vista del nombre de usuario (primeros 12 hex de su SHA-256). */
export function userRefOf(usernameKey: string): string {
  return createHash('sha256').update(usernameKey).digest('hex').slice(0, 12);
}

/** Un evento de seguridad por una sola via: los campos son una lista cerrada, asi nada mas llega al log. */
export function logSecurityEvent(logger: Logger, event: SecurityEvent, fields: SecurityFields = {}): void {
  const { action, userId, targetId, userRef, ip, retryAfterSeconds } = fields;
  const payload = { event, ...(action && { action }), ...(userId && { userId }), ...(targetId && { targetId }), ...(userRef && { userRef }), ...(ip && { ip }), ...(retryAfterSeconds !== undefined && { retryAfterSeconds }) };
  const level = event.endsWith('_failed') || event.endsWith('_blocked') ? 'warn' : 'info';
  logger[level](payload, event);
}

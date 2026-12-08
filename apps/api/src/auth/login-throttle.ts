import type { Logger } from 'pino';
import type { Queryable } from './queryable.ts';
import { ApiError } from './errors.ts';
import { verifyPassword } from './passwords.ts';
import { logSecurityEvent, userRefOf } from './security-log.ts';

/**
 * Freno de verificacion de claves (ADR 0005, NF-09), comun al ingreso y a las acciones que piden la clave
 * (cambiarla, borrar la cuenta, borrar o traspasar a otra persona). Tres topes en 15 minutos:
 * - usuario + IP: 10 fallos. Es el tope bajo: lo agota quien se equivoca o ataca desde su propia IP.
 * - usuario: 30 fallos desde cualquier IP. Mayor, para que una sola IP ajena no pueda bloquear a otra persona (S-06).
 * - IP: 50 fallos con cualquier usuario.
 */
export const LOGIN_WINDOW_MS = 15 * 60_000;
export const LOGIN_MAX_FAILURES_PER_USER_IP = 10;
export const LOGIN_MAX_FAILURES_PER_USER = 30;
export const LOGIN_MAX_FAILURES_PER_IP = 50;
const PURGE_AFTER_MS = 86_400_000;

export interface ThrottleScope {
  /** Nombre de usuario en minusculas de la cuenta cuya clave se verifica. */
  usernameKey: string;
  ip: string | null;
  now: Date;
  logger: Logger;
  /** Para el log: `login`, `change_password`, `delete_account`... */
  action: string;
}

type Counter = 'user_ip' | 'user' | 'ip';

/** Segundos hasta que venza el intento que mantiene el tope superado: el (conteo - tope)-esimo mas antiguo. */
async function secondsUntilBelow(sql: Queryable, counter: Counter, scope: ThrottleScope, count: number, max: number): Promise<number> {
  const since = new Date(scope.now.getTime() - LOGIN_WINDOW_MS);
  const { usernameKey, ip } = scope;
  const offset = count - max;
  const where =
    counter === 'user_ip'
      ? sql`username_key = ${usernameKey} AND ip IS NOT DISTINCT FROM ${ip}::inet`
      : counter === 'user'
        ? sql`username_key = ${usernameKey}`
        : sql`ip = ${ip}::inet`;
  const rows = await sql<{ attempted_at: Date }[]>`
    SELECT attempted_at FROM login_attempts WHERE ${where} AND attempted_at > ${since}
    ORDER BY attempted_at ASC OFFSET ${offset} LIMIT 1`;
  const at = rows[0]?.attempted_at;
  if (!at) return 1;
  return Math.max(1, Math.ceil((at.getTime() + LOGIN_WINDOW_MS - scope.now.getTime()) / 1000));
}

/**
 * Registra el intento ANTES de verificar y despues cuenta (S-02): con peticiones simultaneas, la k-esima en
 * confirmar ve al menos k intentos, asi que a lo sumo `max` llegan a verificar. Si algun tope esta superado,
 * retira su propio intento (un bloqueado no alarga el bloqueo) y responde 429 sin tocar el hash.
 */
async function reserve(sql: Queryable, scope: ThrottleScope): Promise<string> {
  const { usernameKey, ip, now } = scope;
  const since = new Date(now.getTime() - LOGIN_WINDOW_MS);
  const [inserted] = await sql<{ id: string }[]>`
    INSERT INTO login_attempts (username_key, ip, attempted_at) VALUES (${usernameKey}, ${ip}, ${now}) RETURNING id`;
  const id = (inserted as { id: string }).id;
  const [counts] = await sql<{ user_ip: number; by_user: number; by_ip: number }[]>`
    SELECT count(*) FILTER (WHERE username_key = ${usernameKey} AND ip IS NOT DISTINCT FROM ${ip}::inet)::int AS user_ip,
           count(*) FILTER (WHERE username_key = ${usernameKey})::int AS by_user,
           count(*) FILTER (WHERE ${ip}::inet IS NOT NULL AND ip = ${ip}::inet)::int AS by_ip
    FROM login_attempts
    WHERE attempted_at > ${since} AND (username_key = ${usernameKey} OR ip = ${ip}::inet)`;
  // El conteo incluye el intento propio: superar el tope es haber tenido `max` fallos antes.
  const exceeded: { counter: Counter; count: number; max: number }[] = [];
  if ((counts?.user_ip ?? 0) > LOGIN_MAX_FAILURES_PER_USER_IP) exceeded.push({ counter: 'user_ip', count: counts?.user_ip ?? 0, max: LOGIN_MAX_FAILURES_PER_USER_IP });
  if ((counts?.by_user ?? 0) > LOGIN_MAX_FAILURES_PER_USER) exceeded.push({ counter: 'user', count: counts?.by_user ?? 0, max: LOGIN_MAX_FAILURES_PER_USER });
  if ((counts?.by_ip ?? 0) > LOGIN_MAX_FAILURES_PER_IP) exceeded.push({ counter: 'ip', count: counts?.by_ip ?? 0, max: LOGIN_MAX_FAILURES_PER_IP });
  if (exceeded.length === 0) return id;

  // El offset se calcula con el conteo previo (sin el intento propio, que es el mas reciente).
  const waits = await Promise.all(exceeded.map((e) => secondsUntilBelow(sql, e.counter, scope, e.count - 1, e.max)));
  await sql`DELETE FROM login_attempts WHERE id = ${id}`;
  const retryAfterSeconds = Math.max(...waits);
  logSecurityEvent(scope.logger, scope.action === 'login' ? 'auth.login_blocked' : 'auth.password_check_blocked', {
    action: scope.action,
    userRef: userRefOf(usernameKey),
    ip,
    retryAfterSeconds,
  });
  throw new ApiError('RATE_LIMITED', { retryAfterSeconds });
}

/**
 * Corre `verify` bajo el freno. Devuelve su resultado: con `true` el intento se retira (solo cuentan los
 * fallos de credenciales, CA-05); con `false` queda registrado. Los usuarios inexistentes cuentan igual.
 */
export async function withLoginThrottle(sql: Queryable, scope: ThrottleScope, verify: () => Promise<boolean>): Promise<boolean> {
  const id = await reserve(sql, scope);
  const ok = await verify();
  if (ok) {
    await sql`DELETE FROM login_attempts WHERE id = ${id}`;
    return true;
  }
  logSecurityEvent(scope.logger, scope.action === 'login' ? 'auth.login_failed' : 'auth.password_check_failed', {
    action: scope.action,
    userRef: userRefOf(scope.usernameKey),
    ip: scope.ip,
  });
  return false;
}

/**
 * La clave que una persona ya logueada reconfirma (cambiarla, borrar la cuenta, borrar o traspasar a otra
 * persona) pasa por el mismo freno que el ingreso, sobre la cuenta cuya clave se verifica (S-01).
 * Lanza `RATE_LIMITED` o `INVALID_CREDENTIALS`; se llama ANTES de abrir la transaccion de la accion.
 */
export async function assertPasswordUnderThrottle(
  sql: Queryable,
  scope: Omit<ThrottleScope, 'usernameKey'> & { username: string },
  account: { passwordHash: string; password: string },
): Promise<void> {
  const { username, ...rest } = scope;
  const ok = await withLoginThrottle(sql, { ...rest, usernameKey: username.toLowerCase() }, () =>
    verifyPassword(account.passwordHash, account.password),
  );
  if (!ok) throw new ApiError('INVALID_CREDENTIALS');
}

/** Borra lo que tenga mas de 1 dia. Devuelve cuantas filas purgo. */
export async function purgeLoginAttempts(sql: Queryable, now: Date): Promise<number> {
  const rows = await sql`DELETE FROM login_attempts WHERE attempted_at < ${new Date(now.getTime() - PURGE_AFTER_MS)} RETURNING id`;
  return rows.length;
}

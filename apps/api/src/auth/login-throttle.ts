import type { Queryable } from './queryable.ts';
import { ApiError } from './errors.ts';

/** Freno de ingreso (ADR 0005, NF-09): 10 fallos por usuario o 50 por IP en 15 minutos. */
export const LOGIN_WINDOW_MS = 15 * 60_000;
export const LOGIN_MAX_FAILURES_PER_USER = 10;
export const LOGIN_MAX_FAILURES_PER_IP = 50;
const PURGE_AFTER_MS = 86_400_000;

async function secondsUntilBelow(sql: Queryable, column: 'username_key' | 'ip', value: string, count: number, max: number, now: Date): Promise<number> {
  const since = new Date(now.getTime() - LOGIN_WINDOW_MS);
  // El intento que debe vencer para quedar por debajo del tope es el (count - max + 1)-esimo mas antiguo.
  const offset = count - max;
  const rows =
    column === 'username_key'
      ? await sql<{ attempted_at: Date }[]>`
          SELECT attempted_at FROM login_attempts WHERE username_key = ${value} AND attempted_at > ${since}
          ORDER BY attempted_at ASC OFFSET ${offset} LIMIT 1`
      : await sql<{ attempted_at: Date }[]>`
          SELECT attempted_at FROM login_attempts WHERE ip = ${value} AND attempted_at > ${since}
          ORDER BY attempted_at ASC OFFSET ${offset} LIMIT 1`;
  const at = rows[0]?.attempted_at;
  if (!at) return 1;
  return Math.max(1, Math.ceil((at.getTime() + LOGIN_WINDOW_MS - now.getTime()) / 1000));
}

/** Se llama ANTES de verificar la contrasena: si el freno esta activo, responde 429 sin tocar el hash. */
export async function assertLoginAllowed(sql: Queryable, input: { usernameKey: string; ip: string | null; now: Date }): Promise<void> {
  const { usernameKey, ip, now } = input;
  const since = new Date(now.getTime() - LOGIN_WINDOW_MS);
  const [byUser] = await sql<{ n: number }[]>`
    SELECT count(*)::int AS n FROM login_attempts WHERE username_key = ${usernameKey} AND attempted_at > ${since}`;
  if (byUser && byUser.n >= LOGIN_MAX_FAILURES_PER_USER) {
    const retry = await secondsUntilBelow(sql, 'username_key', usernameKey, byUser.n, LOGIN_MAX_FAILURES_PER_USER, now);
    throw new ApiError('RATE_LIMITED', { retryAfterSeconds: retry });
  }
  if (ip) {
    const [byIp] = await sql<{ n: number }[]>`
      SELECT count(*)::int AS n FROM login_attempts WHERE ip = ${ip} AND attempted_at > ${since}`;
    if (byIp && byIp.n >= LOGIN_MAX_FAILURES_PER_IP) {
      const retry = await secondsUntilBelow(sql, 'ip', ip, byIp.n, LOGIN_MAX_FAILURES_PER_IP, now);
      throw new ApiError('RATE_LIMITED', { retryAfterSeconds: retry });
    }
  }
}

/** Solo cuentan los fallos de credenciales. Los usuarios inexistentes cuentan igual (CA-05). */
export async function recordLoginFailure(sql: Queryable, input: { usernameKey: string; ip: string | null; now: Date }): Promise<void> {
  await sql`INSERT INTO login_attempts (username_key, ip, attempted_at) VALUES (${input.usernameKey}, ${input.ip}, ${input.now})`;
}

/** Borra lo que tenga mas de 1 dia. Devuelve cuantas filas purgo. */
export async function purgeLoginAttempts(sql: Queryable, now: Date): Promise<number> {
  const rows = await sql`DELETE FROM login_attempts WHERE attempted_at < ${new Date(now.getTime() - PURGE_AFTER_MS)} RETURNING id`;
  return rows.length;
}

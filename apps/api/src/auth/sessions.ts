import type { Queryable } from './queryable.ts';
import { generateSessionToken, sha256 } from './crypto.ts';

/** Quien hace la peticion, resuelto desde la cookie `bg_session`. */
export interface SessionContext {
  sessionId: string;
  userId: string;
  deviceId: string;
  username: string;
  displayName: string;
  role: 'owner' | 'member';
  mustChangePassword: boolean;
}

const DAY_MS = 86_400_000;
const MINUTE_MS = 60_000;

/** Crea la sesion del dispositivo y devuelve el token (solo existe en la cookie; en la base va su SHA-256). */
export async function createSession(
  tx: Queryable,
  input: { userId: string; deviceId: string; now: Date; ttlDays: number },
): Promise<string> {
  const token = generateSessionToken();
  const expiresAt = new Date(input.now.getTime() + input.ttlDays * DAY_MS);
  // Una sesion por dispositivo: reingresar en el mismo equipo reemplaza la anterior.
  await tx`DELETE FROM auth_sessions WHERE device_id = ${input.deviceId}`;
  await tx`
    INSERT INTO auth_sessions (user_id, device_id, token_hash, created_at, last_used_at, expires_at)
    VALUES (${input.userId}, ${input.deviceId}, ${sha256(token)}, ${input.now}, ${input.now}, ${expiresAt})`;
  return token;
}

interface SessionRow {
  session_id: string;
  user_id: string;
  device_id: string;
  last_used_at: Date;
  username: string;
  display_name: string;
  role: 'owner' | 'member';
  must_change_password: boolean;
}

/**
 * Busca la sesion por el hash del token. Solo vale si no caduco y la cuenta esta activa.
 * Renueva la caducidad como maximo una vez al dia (ventana deslizante) y `last_seen_at` del
 * dispositivo como maximo una vez por minuto (ADR 0011).
 */
export async function resolveSession(
  sql: Queryable,
  token: string,
  options: { now: Date; ttlDays: number },
): Promise<{ context: SessionContext; renewed: boolean } | null> {
  const { now, ttlDays } = options;
  const rows = await sql<SessionRow[]>`
    SELECT s.id AS session_id, s.user_id, s.device_id, s.last_used_at,
           u.username, u.display_name, u.role, u.must_change_password
    FROM auth_sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ${sha256(token)} AND s.expires_at > ${now} AND u.status = 'active'`;
  const row = rows[0];
  if (!row) return null;

  let renewed = false;
  if (now.getTime() - row.last_used_at.getTime() >= DAY_MS) {
    const expiresAt = new Date(now.getTime() + ttlDays * DAY_MS);
    await sql`UPDATE auth_sessions SET last_used_at = ${now}, expires_at = ${expiresAt} WHERE id = ${row.session_id}`;
    renewed = true;
  }
  await sql`
    UPDATE devices SET last_seen_at = ${now}
    WHERE id = ${row.device_id} AND last_seen_at < ${new Date(now.getTime() - MINUTE_MS)}`;

  return {
    renewed,
    context: {
      sessionId: row.session_id,
      userId: row.user_id,
      deviceId: row.device_id,
      username: row.username,
      displayName: row.display_name,
      role: row.role,
      mustChangePassword: row.must_change_password,
    },
  };
}

/** Borra las sesiones de una persona (los dispositivos se conservan, quedan «sin sesion»). */
export async function deleteSessionsOfUser(tx: Queryable, userId: string, exceptSessionId?: string): Promise<void> {
  if (exceptSessionId) await tx`DELETE FROM auth_sessions WHERE user_id = ${userId} AND id <> ${exceptSessionId}`;
  else await tx`DELETE FROM auth_sessions WHERE user_id = ${userId}`;
}

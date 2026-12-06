import type { Queryable } from '../auth/queryable.ts';
import type { Sql } from '../db/client.ts';
import { hashPassword } from '../auth/passwords.ts';
import { deleteSessionsOfUser } from '../auth/sessions.ts';

export type ResetOwnerResult = 'ok' | 'not_found' | 'not_owner';

/**
 * Recuperacion de emergencia del dueno (D-6, ADR 0005): fija la clave que la propia persona eligio,
 * cierra todas sus sesiones y levanta el freno de ingreso para que pueda entrar al tiro.
 * No hay endpoint equivalente: solo se llega aqui con acceso a `DATABASE_URL`.
 */
export async function resetOwnerPassword(
  sql: Sql,
  input: { username: string; newPassword: string; now: Date },
): Promise<ResetOwnerResult> {
  const usernameKey = input.username.toLowerCase();
  const passwordHash = await hashPassword(input.newPassword);
  return sql.begin(async (tx: Queryable) => {
    const [user] = await tx<{ id: string; role: 'owner' | 'member' }[]>`
      SELECT id, role FROM users WHERE username = ${usernameKey} FOR UPDATE`;
    if (!user) return 'not_found' as const;
    if (user.role !== 'owner') return 'not_owner' as const;
    await tx`
      UPDATE users SET password_hash = ${passwordHash}, must_change_password = false, password_changed_at = ${input.now}
      WHERE id = ${user.id}`;
    await deleteSessionsOfUser(tx, user.id);
    await tx`DELETE FROM login_attempts WHERE username_key = ${usernameKey}`;
    return 'ok' as const;
  }) as Promise<ResetOwnerResult>;
}

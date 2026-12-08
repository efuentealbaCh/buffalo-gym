import { CURRENT_LEGAL_VERSIONS, type MeResponse } from '@app/shared';
import type { AccountDeps } from './deps.ts';
import { endConnections, lockAccountTermination } from '../admin/connections.ts';
import { toUser, type UserRow } from './accounts.ts';
import { ApiError } from './errors.ts';
import { assertPasswordUnderThrottle } from './login-throttle.ts';
import { hashPassword } from './passwords.ts';
import { logSecurityEvent } from './security-log.ts';
import { deleteSessionsOfUser, type SessionContext } from './sessions.ts';

async function loadUser(deps: AccountDeps, userId: string): Promise<UserRow> {
  const [row] = await deps.sql<UserRow[]>`
    SELECT id, username, display_name, password_hash, role, status, must_change_password FROM users WHERE id = ${userId}`;
  if (!row) throw new ApiError('UNAUTHENTICATED');
  return row;
}

export async function getMe(deps: AccountDeps, session: SessionContext): Promise<MeResponse> {
  const user = await loadUser(deps, session.userId);
  const [accepted] = await deps.sql<{ n: number }[]>`
    SELECT count(DISTINCT document)::int AS n FROM legal_acceptances
    WHERE user_id = ${session.userId}
      AND ((document = 'terms' AND version = ${CURRENT_LEGAL_VERSIONS.terms})
        OR (document = 'privacy' AND version = ${CURRENT_LEGAL_VERSIONS.privacy}))`;
  const { limits } = deps.config;
  return {
    user: toUser(user),
    deviceId: session.deviceId,
    limits: { customExercises: limits.customExercises, routines: limits.routines, noteChars: limits.noteChars },
    legal: { termsVersion: CURRENT_LEGAL_VERSIONS.terms, privacyVersion: CURRENT_LEGAL_VERSIONS.privacy, pending: (accepted?.n ?? 0) < 2 },
  };
}

export async function updateDisplayName(deps: AccountDeps, userId: string, displayName: string) {
  const [row] = await deps.sql<UserRow[]>`
    UPDATE users SET display_name = ${displayName} WHERE id = ${userId}
    RETURNING id, username, display_name, password_hash, role, status, must_change_password`;
  if (!row) throw new ApiError('UNAUTHENTICATED');
  return toUser(row);
}

/** Cambia la clave: revoca las demas sesiones (los dispositivos se conservan) y quita `must_change_password`. */
export async function changePassword(
  deps: AccountDeps,
  session: SessionContext,
  input: { currentPassword: string; newPassword: string },
  ip: string | null,
): Promise<void> {
  const user = await loadUser(deps, session.userId);
  await assertPasswordUnderThrottle(
    deps.sql,
    { username: user.username, ip, now: deps.now(), logger: deps.logger, action: 'change_password' },
    { passwordHash: user.password_hash, password: input.currentPassword },
  );
  const passwordHash = await hashPassword(input.newPassword);
  const now = deps.now();
  await deps.sql.begin(async (tx) => {
    await tx`
      UPDATE users SET password_hash = ${passwordHash}, must_change_password = false, password_changed_at = ${now}
      WHERE id = ${session.userId}`;
    await deleteSessionsOfUser(tx, session.userId, session.sessionId);
  });
  logSecurityEvent(deps.logger, 'auth.password_changed', { userId: session.userId, ip });
}

/** Registra la aceptacion de la version vigente; si la persona vio otra, `LEGAL_VERSION_MISMATCH`. */
export async function acceptLegal(
  deps: AccountDeps,
  userId: string,
  versions: { termsVersion: string; privacyVersion: string },
): Promise<void> {
  if (versions.termsVersion !== CURRENT_LEGAL_VERSIONS.terms || versions.privacyVersion !== CURRENT_LEGAL_VERSIONS.privacy) {
    throw new ApiError('LEGAL_VERSION_MISMATCH');
  }
  const now = deps.now();
  await deps.sql`
    INSERT INTO legal_acceptances (user_id, document, version, accepted_at)
    VALUES (${userId}, 'terms', ${versions.termsVersion}, ${now}), (${userId}, 'privacy', ${versions.privacyVersion}, ${now})
    ON CONFLICT DO NOTHING`;
}

/** `DELETE /me` (CA-37, CA-58): borra todo lo de la persona. El dueno con otros usuarios debe traspasar antes (CA-45). */
export async function deleteOwnAccount(deps: AccountDeps, session: SessionContext, password: string, ip: string | null): Promise<void> {
  const user = await loadUser(deps, session.userId);
  await assertPasswordUnderThrottle(
    deps.sql,
    { username: user.username, ip, now: deps.now(), logger: deps.logger, action: 'delete_account' },
    { passwordHash: user.password_hash, password },
  );
  await deps.sql.begin(async (tx) => {
    // Orden de candados (admin/connections.ts): advisory de terminacion, la propia fila y luego conexiones.
    await lockAccountTermination(tx);
    // El rol se lee con la fila bloqueada: un traspaso que termino mientras se verificaba la clave cuenta.
    const [locked] = await tx<{ role: 'owner' | 'member' }[]>`SELECT role FROM users WHERE id = ${user.id} FOR UPDATE`;
    if (locked?.role === 'owner') {
      const [counted] = await tx<{ others: number }[]>`SELECT count(*)::int AS others FROM users WHERE id <> ${user.id}`;
      if ((counted?.others ?? 0) > 0) throw new ApiError('OWNER_TRANSFER_REQUIRED');
    }
    await endConnections(tx, user.id);
    await tx`DELETE FROM users WHERE id = ${user.id}`;
  });
  logSecurityEvent(deps.logger, 'auth.account_deleted', { userId: user.id, ip });
}

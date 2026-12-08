import type { AccountDeps } from '../auth/deps.ts';
import type { Queryable } from '../auth/queryable.ts';
import { assertAccountCapacity, lockRegistration } from '../auth/accounts.ts';
import { generateTemporaryPassword } from '../auth/crypto.ts';
import { ApiError } from '../auth/errors.ts';
import { assertPasswordUnderThrottle } from '../auth/login-throttle.ts';
import { hashPassword } from '../auth/passwords.ts';
import { logSecurityEvent } from '../auth/security-log.ts';
import { deleteSessionsOfUser } from '../auth/sessions.ts';
import { endConnections, lockAccountTermination } from './connections.ts';
import { countPendingInvitations } from './invitations.ts';

export async function listUsers(deps: AccountDeps) {
  const rows = await deps.sql<
    { id: string; username: string; display_name: string; role: 'owner' | 'member'; status: 'active' | 'disabled'; created_at: Date; device_count: number }[]
  >`
    SELECT u.id, u.username, u.display_name, u.role, u.status, u.created_at,
           (SELECT count(*)::int FROM devices d WHERE d.user_id = u.id) AS device_count
    FROM users u ORDER BY u.created_at ASC, u.username ASC`;
  return rows.map((row) => ({
    id: row.id,
    username: row.username,
    displayName: row.display_name,
    role: row.role,
    status: row.status,
    createdAt: row.created_at.toISOString(),
    deviceCount: row.device_count,
  }));
}

export async function getSettings(deps: AccountDeps) {
  const [row] = await deps.sql<{ max_accounts: number; active: number }[]>`
    SELECT (SELECT max_accounts FROM app_settings WHERE id) AS max_accounts,
           (SELECT count(*)::int FROM users WHERE status = 'active') AS active`;
  return {
    maxAccounts: row?.max_accounts ?? deps.config.defaultMaxAccounts,
    activeAccounts: row?.active ?? 0,
    pendingInvitations: await countPendingInvitations(deps.sql, deps.now()),
    limits: deps.config.limits,
  };
}

export async function updateMaxAccounts(deps: AccountDeps, ownerId: string, maxAccounts: number): Promise<number> {
  await deps.sql`
    INSERT INTO app_settings (id, max_accounts, updated_at, updated_by) VALUES (true, ${maxAccounts}, ${deps.now()}, ${ownerId})
    ON CONFLICT (id) DO UPDATE SET max_accounts = EXCLUDED.max_accounts, updated_at = EXCLUDED.updated_at, updated_by = EXCLUDED.updated_by`;
  return maxAccounts;
}

interface TargetRow {
  id: string;
  role: 'owner' | 'member';
  status: 'active' | 'disabled';
  display_name: string;
}

/** La cuenta objetivo de una accion de administracion: no existe -> NOT_FOUND; es la propia -> FORBIDDEN. */
async function findTarget(tx: Queryable, ownerId: string, targetId: string): Promise<TargetRow> {
  if (targetId === ownerId) throw new ApiError('FORBIDDEN');
  const [row] = await tx<TargetRow[]>`SELECT id, role, status, display_name FROM users WHERE id = ${targetId} FOR UPDATE`;
  if (!row) throw new ApiError('NOT_FOUND');
  return row;
}

/** La clave del dueno, con el mismo freno que el ingreso (S-01); antes de abrir la transaccion de la accion. */
async function assertOwnerPassword(deps: AccountDeps, ownerId: string, password: string, ip: string | null, action: string): Promise<void> {
  const [owner] = await deps.sql<{ username: string; password_hash: string }[]>`SELECT username, password_hash FROM users WHERE id = ${ownerId}`;
  if (!owner) throw new ApiError('INVALID_CREDENTIALS');
  await assertPasswordUnderThrottle(
    deps.sql,
    { username: owner.username, ip, now: deps.now(), logger: deps.logger, action },
    { passwordHash: owner.password_hash, password },
  );
}

/** CA-47: clave temporal de 16 caracteres, una sola vez; cierra las sesiones y obliga a cambiarla. Exige la clave del dueno (S-07). */
export async function resetMemberPassword(deps: AccountDeps, ownerId: string, targetId: string, password: string, ip: string | null): Promise<string> {
  await assertOwnerPassword(deps, ownerId, password, ip, 'reset_member_password');
  const temporaryPassword = generateTemporaryPassword();
  const passwordHash = await hashPassword(temporaryPassword);
  const now = deps.now();
  await deps.sql.begin(async (tx) => {
    await findTarget(tx, ownerId, targetId);
    await tx`
      UPDATE users SET password_hash = ${passwordHash}, must_change_password = true, password_changed_at = ${now}
      WHERE id = ${targetId}`;
    await deleteSessionsOfUser(tx, targetId);
  });
  logSecurityEvent(deps.logger, 'admin.member_password_reset', { userId: ownerId, targetId, ip });
  return temporaryPassword;
}

/** Desactivar borra sesiones y conexiones y conserva los datos (CA-47). */
export async function deactivateUser(deps: AccountDeps, ownerId: string, targetId: string): Promise<void> {
  const now = deps.now();
  await deps.sql.begin(async (tx) => {
    await lockAccountTermination(tx); // orden de candados: ver admin/connections.ts
    const target = await findTarget(tx, ownerId, targetId);
    if (target.status === 'disabled') return;
    await tx`UPDATE users SET status = 'disabled', disabled_at = ${now} WHERE id = ${targetId}`;
    await deleteSessionsOfUser(tx, targetId);
    await endConnections(tx, targetId);
  });
  logSecurityEvent(deps.logger, 'admin.user_deactivated', { userId: ownerId, targetId });
}

/** Reactivar vuelve a comprobar el tope, con el mismo candado que el registro (I-7). */
export async function reactivateUser(deps: AccountDeps, ownerId: string, targetId: string): Promise<void> {
  await deps.sql.begin(async (tx) => {
    await lockRegistration(tx);
    const target = await findTarget(tx, ownerId, targetId);
    if (target.status === 'active') return;
    await assertAccountCapacity(tx);
    await tx`UPDATE users SET status = 'active', disabled_at = NULL WHERE id = ${targetId}`;
  });
}

/** Borra una cuenta ya desactivada, a pedido de esa persona; exige la clave del dueno. */
export async function deleteUser(deps: AccountDeps, ownerId: string, targetId: string, password: string, ip: string | null): Promise<void> {
  await assertOwnerPassword(deps, ownerId, password, ip, 'delete_user');
  await deps.sql.begin(async (tx) => {
    await lockAccountTermination(tx); // orden de candados: ver admin/connections.ts
    const target = await findTarget(tx, ownerId, targetId);
    if (target.status !== 'disabled') throw new ApiError('ACCOUNT_NOT_DISABLED');
    await endConnections(tx, targetId);
    await tx`DELETE FROM users WHERE id = ${targetId}`;
  });
  logSecurityEvent(deps.logger, 'admin.user_deleted', { userId: ownerId, targetId, ip });
}

/** Traspasa el rol de dueno. Los dos cambios van en una transaccion: nunca hay dos duenos (I-6) ni ninguno. */
export async function transferOwnership(deps: AccountDeps, ownerId: string, targetId: string, password: string, ip: string | null): Promise<void> {
  await assertOwnerPassword(deps, ownerId, password, ip, 'transfer_ownership');
  await deps.sql.begin(async (tx) => {
    // Orden de candados (admin/connections.ts): el advisory de terminacion y despues ambas filas por id.
    await lockAccountTermination(tx);
    await tx`SELECT id FROM users WHERE id IN (${ownerId}, ${targetId}) ORDER BY id FOR UPDATE`;
    // Leido con la fila ya bloqueada: si un traspaso concurrente ya lo dejo como miembro -> FORBIDDEN, no 500.
    const [current] = await tx<{ role: 'owner' | 'member' }[]>`SELECT role FROM users WHERE id = ${ownerId}`;
    if (current?.role !== 'owner') throw new ApiError('FORBIDDEN');
    const target = await findTarget(tx, ownerId, targetId);
    if (target.status === 'disabled') throw new ApiError('ACCOUNT_DISABLED', { status: 409 });
    await tx`UPDATE users SET role = 'member' WHERE id = ${ownerId} AND role = 'owner'`;
    await tx`UPDATE users SET role = 'owner' WHERE id = ${targetId}`;
  });
  logSecurityEvent(deps.logger, 'admin.ownership_transferred', { userId: ownerId, targetId, ip });
}

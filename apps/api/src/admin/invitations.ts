import type { Queryable } from '../auth/queryable.ts';
import type { ValidateInvitationResponse } from '@app/shared';
import { assertAccountCapacity, findUsableInvitation } from '../auth/accounts.ts';
import { generateInvitationCode, sha256 } from '../auth/crypto.ts';
import type { AccountDeps } from '../auth/deps.ts';
import { ApiError } from '../auth/errors.ts';

const DAY_MS = 86_400_000;
/** Ultimos caracteres del codigo que se guardan para reconocerlo en la lista (nunca el codigo completo). */
const CODE_HINT_CHARS = 4;

type InvitationStatus = 'pending' | 'used' | 'expired' | 'revoked';

function statusOf(row: { used_at: Date | null; revoked_at: Date | null; expires_at: Date }, now: Date): InvitationStatus {
  if (row.used_at) return 'used';
  if (row.revoked_at) return 'revoked';
  return row.expires_at.getTime() <= now.getTime() ? 'expired' : 'pending';
}

/** Invitaciones sin usar, sin revocar y sin vencer. */
export async function countPendingInvitations(sql: Queryable, now: Date): Promise<number> {
  const [row] = await sql<{ n: number }[]>`
    SELECT count(*)::int AS n FROM invitations WHERE used_at IS NULL AND revoked_at IS NULL AND expires_at > ${now}`;
  return row?.n ?? 0;
}

/**
 * `POST /invitations`. El codigo (128 bits) se devuelve una sola vez; en la base solo va su SHA-256.
 * Se serializa por el dueno para que el tope de pendientes no se pase con peticiones simultaneas.
 */
export async function createInvitation(deps: AccountDeps, ownerId: string): Promise<{ id: string; code: string; expiresAt: string }> {
  const code = generateInvitationCode();
  const now = deps.now();
  const expiresAt = new Date(now.getTime() + deps.config.invitationTtlDays * DAY_MS);
  const id = await deps.sql.begin(async (tx) => {
    await tx`SELECT id FROM users WHERE id = ${ownerId} FOR UPDATE`;
    await assertAccountCapacity(tx);
    if ((await countPendingInvitations(tx, now)) >= deps.config.limits.pendingInvitations) throw new ApiError('INVITATION_LIMIT_REACHED');
    const [row] = await tx<{ id: string }[]>`
      INSERT INTO invitations (code_hash, code_hint, created_by, created_at, expires_at)
      VALUES (${sha256(code)}, ${code.slice(-CODE_HINT_CHARS)}, ${ownerId}, ${now}, ${expiresAt}) RETURNING id`;
    return (row as { id: string }).id;
  });
  return { id: id as string, code, expiresAt: expiresAt.toISOString() };
}

export async function listInvitations(deps: AccountDeps) {
  const now = deps.now();
  const rows = await deps.sql<
    { id: string; code_hint: string | null; created_at: Date; expires_at: Date; used_at: Date | null; revoked_at: Date | null; used_by_name: string | null }[]
  >`
    SELECT i.id, i.code_hint, i.created_at, i.expires_at, i.used_at, i.revoked_at, u.display_name AS used_by_name
    FROM invitations i LEFT JOIN users u ON u.id = i.used_by
    ORDER BY i.created_at DESC`;
  return rows.map((row) => ({
    id: row.id,
    createdAt: row.created_at.toISOString(),
    expiresAt: row.expires_at.toISOString(),
    status: statusOf(row, now),
    // Las invitaciones previas a la migracion 0002 no tienen pista.
    codeHint: row.code_hint,
    usedBy: row.used_by_name === null ? null : { displayName: row.used_by_name },
  }));
}

/** `DELETE /invitations/:id` (CA-44): revoca. Una ya usada responde `INVITATION_USED`. */
export async function revokeInvitation(deps: AccountDeps, id: string): Promise<void> {
  const now = deps.now();
  await deps.sql.begin(async (tx) => {
    const [row] = await tx<{ used_at: Date | null; revoked_at: Date | null }[]>`
      SELECT used_at, revoked_at FROM invitations WHERE id = ${id} FOR UPDATE`;
    if (!row) throw new ApiError('NOT_FOUND');
    if (row.used_at) throw new ApiError('INVITATION_USED');
    if (!row.revoked_at) await tx`UPDATE invitations SET revoked_at = ${now} WHERE id = ${id}`;
  });
}

/**
 * `POST /auth/invitations/validate`: dice quien invita y hasta cuando vale, sin consumir nada. Falla
 * con los mismos errores que el registro (CA-04) y ademas avisa si ya no caben mas cuentas.
 */
export async function validateInvitation(deps: AccountDeps, code: string): Promise<ValidateInvitationResponse> {
  const invitation = await findUsableInvitation(deps.sql, sha256(code.trim()), deps.now(), false);
  await assertAccountCapacity(deps.sql);
  const [inviter] = await deps.sql<{ display_name: string }[]>`SELECT display_name FROM users WHERE id = ${invitation.createdBy}`;
  return { invitedBy: { displayName: inviter?.display_name ?? '' }, expiresAt: invitation.expiresAt.toISOString() };
}

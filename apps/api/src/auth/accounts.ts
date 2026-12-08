import { CURRENT_LEGAL_VERSIONS, type DeviceInput, type LegalInput, type User } from '@app/shared';
import type { Queryable } from './queryable.ts';
import type { AccountDeps } from './deps.ts';
import { safeEqual, sha256 } from './crypto.ts';
import { registerDevice } from './devices.ts';
import { ApiError } from './errors.ts';
import { withLoginThrottle } from './login-throttle.ts';
import { hashPassword, verifyDummyPassword, verifyPassword } from './passwords.ts';
import { createSession } from './sessions.ts';

export interface AuthResult {
  user: User;
  deviceId: string;
  /** Token de sesion en claro: solo se entrega en la cookie. */
  token: string;
}

export interface UserRow {
  id: string;
  username: string;
  display_name: string;
  password_hash: string;
  role: 'owner' | 'member';
  status: 'active' | 'disabled';
  must_change_password: boolean;
}

export function toUser(row: Pick<UserRow, 'id' | 'username' | 'display_name' | 'role' | 'must_change_password'>): User {
  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name,
    role: row.role,
    mustChangePassword: row.must_change_password,
  };
}

const REGISTRATION_LOCK = 'buffalo-gym:registration';

/**
 * Candado de la transaccion que crea o reactiva cuentas (I-7). Es advisory porque el tope compara
 * filas y no se puede expresar como CHECK. Lo toman registro, setup y reactivacion.
 */
export async function lockRegistration(tx: Queryable): Promise<void> {
  await tx`SELECT pg_advisory_xact_lock(hashtextextended(${REGISTRATION_LOCK}, 0))`;
}

/** Cuentas activas contra `app_settings.max_accounts` (las desactivadas no cuentan). */
export async function assertAccountCapacity(tx: Queryable): Promise<void> {
  const [row] = await tx<{ active: number; max: number }[]>`
    SELECT (SELECT count(*)::int FROM users WHERE status = 'active') AS active,
           (SELECT max_accounts FROM app_settings WHERE id) AS max`;
  if (!row || row.max === null || row.active >= row.max) throw new ApiError('ACCOUNT_LIMIT_REACHED');
}

/** Crea la fila unica de `app_settings` si falta; nunca pisa el tope que el dueno ya configuro. */
export async function ensureAppSettings(sql: Queryable, defaultMaxAccounts: number): Promise<void> {
  await sql`INSERT INTO app_settings (id, max_accounts) VALUES (true, ${defaultMaxAccounts}) ON CONFLICT (id) DO NOTHING`;
}

/** Las versiones aceptadas deben ser las vigentes (CA-49). */
function assertCurrentLegal(legal: LegalInput): void {
  if (legal.termsVersion !== CURRENT_LEGAL_VERSIONS.terms || legal.privacyVersion !== CURRENT_LEGAL_VERSIONS.privacy) {
    throw new ApiError('LEGAL_ACCEPTANCE_REQUIRED');
  }
}

async function insertUser(
  tx: Queryable,
  input: { username: string; displayName: string; passwordHash: string; role: 'owner' | 'member'; now: Date },
): Promise<UserRow> {
  const rows = await tx<UserRow[]>`
    INSERT INTO users (username, display_name, password_hash, role, adult_declared_at, created_at, password_changed_at)
    VALUES (${input.username}, ${input.displayName}, ${input.passwordHash}, ${input.role}, ${input.now}, ${input.now}, ${input.now})
    ON CONFLICT (username) DO NOTHING
    RETURNING id, username, display_name, password_hash, role, status, must_change_password`;
  const row = rows[0];
  if (!row) throw new ApiError('USERNAME_TAKEN');
  return row;
}

export async function recordLegalAcceptance(tx: Queryable, userId: string, versions: { termsVersion: string; privacyVersion: string }, now: Date): Promise<void> {
  await tx`
    INSERT INTO legal_acceptances (user_id, document, version, accepted_at)
    VALUES (${userId}, 'terms', ${versions.termsVersion}, ${now}), (${userId}, 'privacy', ${versions.privacyVersion}, ${now})
    ON CONFLICT DO NOTHING`;
}

async function openSession(tx: Queryable, deps: AccountDeps, user: UserRow, device: DeviceInput): Promise<AuthResult> {
  const now = deps.now();
  const deviceId = await registerDevice(tx, { userId: user.id, device, now, limit: deps.config.deviceLimit });
  const token = await createSession(tx, { userId: user.id, deviceId, now, ttlDays: deps.config.sessionTtlDays });
  return { user: toUser(user), deviceId, token };
}

export interface NewAccountInput {
  username: string;
  displayName: string;
  password: string;
  legal: LegalInput;
  device: DeviceInput;
}

async function assertSetupAllowed(deps: AccountDeps, setupCode: string, q: Queryable): Promise<void> {
  const [existing] = await q<{ total: number }[]>`SELECT count(*)::int AS total FROM users`;
  if ((existing?.total ?? 0) > 0) throw new ApiError('SETUP_ALREADY_DONE');
  if (!deps.config.setupCode || !safeEqual(setupCode, deps.config.setupCode)) throw new ApiError('SETUP_CODE_INVALID');
}

/** `POST /auth/setup` (CA-03): crea al dueno si no hay usuarios y el codigo de instalacion es correcto. */
export async function setupOwner(deps: AccountDeps, input: NewAccountInput & { setupCode: string }): Promise<AuthResult> {
  assertCurrentLegal(input.legal);
  // Se rechaza barato antes de hashear; la transaccion lo vuelve a comprobar bajo el candado.
  await assertSetupAllowed(deps, input.setupCode, deps.sql);
  const passwordHash = await hashPassword(input.password);
  return deps.sql.begin(async (tx) => {
    await lockRegistration(tx);
    await assertSetupAllowed(deps, input.setupCode, tx);
    await ensureAppSettings(tx, deps.config.defaultMaxAccounts);
    const now = deps.now();
    const user = await insertUser(tx, { username: input.username, displayName: input.displayName, passwordHash, role: 'owner', now });
    await recordLegalAcceptance(tx, user.id, input.legal, now);
    return openSession(tx, deps, user, input.device);
  }) as Promise<AuthResult>;
}

export interface UsableInvitation {
  id: string;
  createdBy: string;
  expiresAt: Date;
}

/** Devuelve la invitacion si sirve; si no, el error con el motivo (CA-04). */
export async function findUsableInvitation(q: Queryable, codeHash: Buffer, now: Date, lock: boolean): Promise<UsableInvitation> {
  type Row = { id: string; created_by: string; expires_at: Date; used_at: Date | null; revoked_at: Date | null };
  const rows = lock
    ? await q<Row[]>`
        SELECT id, created_by, expires_at, used_at, revoked_at FROM invitations WHERE code_hash = ${codeHash} FOR UPDATE`
    : await q<Row[]>`
        SELECT id, created_by, expires_at, used_at, revoked_at FROM invitations WHERE code_hash = ${codeHash}`;
  const invitation = rows[0];
  if (!invitation) throw new ApiError('INVITATION_INVALID');
  if (invitation.used_at) throw new ApiError('INVITATION_USED');
  if (invitation.revoked_at) throw new ApiError('INVITATION_REVOKED');
  if (invitation.expires_at.getTime() <= now.getTime()) throw new ApiError('INVITATION_EXPIRED');
  return { id: invitation.id, createdBy: invitation.created_by, expiresAt: invitation.expires_at };
}

/**
 * `POST /auth/register` (CA-04, CA-43, CA-49). Una transaccion con candado (I-7): valida el
 * codigo, comprueba el tope, crea la cuenta con sus aceptaciones y consume la invitacion.
 */
export async function registerMember(deps: AccountDeps, input: NewAccountInput & { invitationCode: string }): Promise<AuthResult> {
  const codeHash = sha256(input.invitationCode.trim());
  // Se rechaza barato antes de hashear; la transaccion lo vuelve a comprobar bajo el candado.
  await findUsableInvitation(deps.sql, codeHash, deps.now(), false);
  const passwordHash = await hashPassword(input.password);
  return deps.sql.begin(async (tx) => {
    await lockRegistration(tx);
    const now = deps.now();
    const invitation = await findUsableInvitation(tx, codeHash, now, true);
    await assertAccountCapacity(tx);
    assertCurrentLegal(input.legal);
    const user = await insertUser(tx, { username: input.username, displayName: input.displayName, passwordHash, role: 'member', now });
    await recordLegalAcceptance(tx, user.id, input.legal, now);
    await tx`UPDATE invitations SET used_at = ${now}, used_by = ${user.id} WHERE id = ${invitation.id}`;
    return openSession(tx, deps, user, input.device);
  }) as Promise<AuthResult>;
}

/** `POST /auth/login` (CA-05): sin distinguir cuenta inexistente de clave mala; freno por usuario e IP. */
export async function login(
  deps: AccountDeps,
  input: { username: string; password: string; device: DeviceInput; ip: string | null },
): Promise<AuthResult> {
  const { sql } = deps;
  const usernameKey = input.username.toLowerCase();

  const rows = await sql<UserRow[]>`
    SELECT id, username, display_name, password_hash, role, status, must_change_password FROM users WHERE username = ${usernameKey}`;
  const user = rows[0];
  // El intento se registra antes de verificar (S-02) y la verificacion no distingue cuenta inexistente de clave mala.
  const valid = await withLoginThrottle(sql, { usernameKey, ip: input.ip, now: deps.now(), logger: deps.logger, action: 'login' }, async () =>
    user ? verifyPassword(user.password_hash, input.password) : verifyDummyPassword(input.password),
  );
  if (!user || !valid) throw new ApiError('INVALID_CREDENTIALS');
  // Solo con la clave correcta se revela que la cuenta esta desactivada.
  if (user.status === 'disabled') throw new ApiError('ACCOUNT_DISABLED');

  return sql.begin((tx) => openSession(tx, deps, user, input.device)) as Promise<AuthResult>;
}

import {
  type MutationEnvelope,
  type MutationResult,
  type PushRequest,
  type PushResponse,
  type SyncRejectCode,
  type ValidatedMutation,
  validateMutation,
} from '@app/shared';
import postgres from 'postgres';
import type { AccountDeps } from '../../auth/deps.ts';
import { ApiError } from '../../auth/errors.ts';
import type { Queryable } from '../../auth/queryable.ts';
import type { SessionContext } from '../../auth/sessions.ts';
import { applyMutation } from './entities.ts';
import { assertNoteWithinLimit, limitDetailsFor } from './limits.ts';
import { type SyncContext, SyncReject } from './types.ts';

const DAY_MS = 86_400_000;
const IDEMPOTENCY_DAYS = 30;
/** Un reloj adelantado mas que esto se recorta a la hora del servidor (ADR 0006). */
const CLOCK_SKEW_MS = 5 * 60_000;

interface Seen {
  status: 'applied' | 'stale' | 'rejected';
  code: string | null;
}

/** Candado por usuario: serializa toda escritura sincronizable de la persona, para que sus `seq` salgan en orden. */
export async function lockUserSync(tx: Queryable, userId: string): Promise<void> {
  await tx`SELECT pg_advisory_xact_lock(hashtextextended(${`buffalo-gym:sync:${userId}`}, 0))`;
}

/**
 * La fila propia de `users`, antes de cualquier otro candado de fila (ver admin/connections.ts): las FK la
 * piden igual al escribir, pero tarde, y un borrado de la cuenta a la vez se cruzaba en deadlock. Si la
 * cuenta ya no existe o se desactivo mientras se esperaba, la sesion tampoco: no se escribe nada.
 */
async function lockOwnAccount(tx: Queryable, userId: string): Promise<void> {
  const [account] = await tx<{ status: 'active' | 'disabled' }[]>`SELECT status FROM users WHERE id = ${userId} FOR KEY SHARE`;
  if (account?.status !== 'active') throw new ApiError('UNAUTHENTICATED');
}

function clampClientTime(clientUpdatedAt: string, now: Date): string {
  const at = Date.parse(clientUpdatedAt);
  return at > now.getTime() + CLOCK_SKEW_MS ? now.toISOString() : new Date(at).toISOString();
}

/** Los errores de integridad de la base (clases 22 y 23) son datos invalidos de esa mutacion, no un fallo del lote. */
function toRejection(error: unknown): SyncReject | null {
  if (error instanceof SyncReject) return error;
  if (error instanceof postgres.PostgresError && (error.code.startsWith('22') || error.code.startsWith('23'))) {
    return new SyncReject('VALIDATION_FAILED');
  }
  return null;
}

async function record(tx: Queryable, userId: string, mutationId: string, status: Seen['status'], code: string | null, now: Date): Promise<void> {
  await tx`
    INSERT INTO applied_mutations (user_id, mutation_id, status, code, applied_at)
    VALUES (${userId}, ${mutationId}, ${status}, ${code}, ${now})
    ON CONFLICT (user_id, mutation_id) DO NOTHING`;
}

/**
 * Purga global (no solo del que empuja) por antiguedad, con el indice `applied_mutations_age`. `SKIP LOCKED`
 * evita esperar o chocar (deadlock) con otro push que purga las mismas filas al mismo tiempo.
 */
async function purgeAppliedMutations(tx: Queryable, now: Date): Promise<void> {
  const cutoff = new Date(now.getTime() - IDEMPOTENCY_DAYS * DAY_MS);
  await tx`
    DELETE FROM applied_mutations WHERE ctid IN (
      SELECT ctid FROM applied_mutations WHERE applied_at < ${cutoff} FOR UPDATE SKIP LOCKED)`;
}

function rejected(mutationId: string, code: SyncRejectCode, details?: Record<string, unknown>): MutationResult {
  return { mutationId, status: 'rejected', code, ...(details ? { details } : {}) };
}

async function processOne(ctx: SyncContext, seen: Map<string, Seen>, envelope: MutationEnvelope): Promise<MutationResult> {
  const { mutationId } = envelope;
  const validated = validateMutation(envelope);
  const previous = seen.get(mutationId);

  if (previous) {
    if (previous.status !== 'rejected') return { mutationId, status: 'duplicate' };
    // Se repite el mismo rechazo. El detalle del limite se recalcula desde la mutacion reenviada.
    const code = previous.code as SyncRejectCode;
    const details = code === 'LIMIT_EXCEEDED' && validated.ok ? limitDetailsFor(validated.mutation, ctx.limits, ctx.volume) : undefined;
    return rejected(mutationId, code, details);
  }

  const remember = async (status: Seen['status'], code: string | null) => {
    seen.set(mutationId, { status, code });
    await record(ctx.tx, ctx.userId, mutationId, status, code, ctx.now);
  };

  if (!validated.ok) {
    await remember('rejected', 'VALIDATION_FAILED');
    return rejected(mutationId, 'VALIDATION_FAILED');
  }
  const mutation: ValidatedMutation = { ...validated.mutation, clientUpdatedAt: clampClientTime(envelope.clientUpdatedAt, ctx.now) };

  try {
    // Un savepoint por mutacion: si falla, se deshace solo esa y el lote sigue.
    const outcome = await (ctx.tx as postgres.TransactionSql).savepoint(async (sp) => {
      assertNoteWithinLimit(mutation, ctx.limits);
      return applyMutation({ ...ctx, tx: sp }, mutation);
    });
    await remember(outcome, null);
    return { mutationId, status: outcome };
  } catch (error) {
    const rejection = toRejection(error);
    if (!rejection) throw error;
    await remember('rejected', rejection.code);
    return rejected(mutationId, rejection.code, rejection.details);
  }
}

/**
 * `POST /sync/push` (ADR 0006): una transaccion con el candado del usuario, un savepoint por mutacion e
 * idempotencia por `mutationId`. El dispositivo sale de la sesion; el cuerpo no lo declara.
 */
export async function pushMutations(deps: AccountDeps, session: SessionContext, request: PushRequest): Promise<PushResponse> {
  const now = deps.now();
  const { userId } = session;
  const response = await deps.sql.begin(async (tx) => {
    await lockUserSync(tx, userId);
    await lockOwnAccount(tx, userId);
    await purgeAppliedMutations(tx, now);

    const ids = [...new Set(request.mutations.map((m) => m.mutationId))];
    const known = ids.length === 0 ? [] : await tx<{ mutation_id: string; status: Seen['status']; code: string | null }[]>`
      SELECT mutation_id, status, code FROM applied_mutations WHERE user_id = ${userId} AND mutation_id = ANY(${ids}::uuid[])`;
    const seen = new Map<string, Seen>(known.map((row) => [row.mutation_id, { status: row.status, code: row.code }]));

    const ctx: SyncContext = { tx, userId, now, limits: deps.config.limits, volume: deps.config.volume };
    const results: MutationResult[] = [];
    for (const envelope of request.mutations) results.push(await processOne(ctx, seen, envelope));

    await tx`UPDATE devices SET last_push_at = ${now} WHERE id = ${session.deviceId} AND user_id = ${userId}`;
    return { results };
  });
  return response as PushResponse;
}

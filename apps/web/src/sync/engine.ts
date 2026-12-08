/**
 * Motor de sincronización sobre el outbox (ADR 0006): un ciclo = push de mutaciones idempotentes y después pull
 * por cursor `seq`. Es lógica sin React ni temporizadores: `controller.ts` decide cuándo correrla.
 *
 * Reglas que vigila este archivo:
 * - `exercisePref` y `userSettings` NUNCA se envían con `delete` (quitar = upsert con valores por defecto).
 * - Se adopta siempre el cursor que devuelve el servidor, aunque sea menor (cursor mayor que la secuencia → 0).
 * - `pending` se recorta a `MAX_PENDING_COUNT`.
 * - Lo rechazado nunca se pierde: pasa a `rejected` con su código.
 * - Tras un `stale` (o un `duplicate`, que puede repetir un `stale` cuya respuesta se perdió) de un upsert el cursor
 *   vuelve a 0 (el de un delete no: no hay versión que recuperar y descartar una sesión mandaría decenas): la versión que manda el servidor puede estar ya detrás del cursor y el pull no la repetiría.
 */
import {
  MAX_PENDING_COUNT,
  MAX_PUSH_MUTATIONS,
  type MutationEnvelope,
  type PullChange,
  type PullResponse,
  type PushRequest,
  type PushResponse,
} from '@app/shared';
import { SYNC_CONFIG } from './config.ts';
import type { OutboxRow, RejectedRow, UserDb } from '../local-db/user-db.ts';
import { ackOutbox, countPending, listOutbox } from '../local-db/outbox.ts';

/** Lo que el motor necesita de la API (el cliente tipado lo cumple). */
export interface SyncApi {
  sync: {
    push: (req: PushRequest, signal?: AbortSignal) => Promise<PushResponse>;
    pull: (query: { cursor: number; limit?: number | undefined; pending?: number | undefined }, signal?: AbortSignal) => Promise<PullResponse>;
  };
}

export interface CycleDeps {
  api: SyncApi;
  db: UserDb;
  now: () => Date;
  signal?: AbortSignal;
  /** Versión de catálogo que informó el pull (0 = aún no hay catálogo). */
  onCatalogVersion?: (version: number) => void | Promise<void>;
}

export interface CycleResult {
  pushed: number;
  rejected: number;
  pulled: number;
  cursor: number;
}

const NON_DELETABLE = new Set(['exercisePref', 'userSettings']);

export function pendingForServer(count: number): number {
  return Math.min(Math.max(0, count), MAX_PENDING_COUNT);
}

export async function readSyncState(db: UserDb): Promise<{ cursor: number; lastSuccessAt: string | null }> {
  const [cursor, last] = await Promise.all([db.syncState.get('cursor'), db.syncState.get('lastSuccessAt')]);
  return { cursor: typeof cursor?.value === 'number' ? cursor.value : 0, lastSuccessAt: typeof last?.value === 'string' ? last.value : null };
}

function toEnvelope(row: OutboxRow): MutationEnvelope {
  const { mutationId, entity, op, id, clientUpdatedAt, data } = row;
  return { mutationId, entity, op, id, clientUpdatedAt, ...(op === 'upsert' && data !== undefined ? { data } : {}) };
}

/** Toma del outbox el siguiente lote: hasta 500 mutaciones y bajo el presupuesto de bytes. */
function takeBatch(rows: readonly OutboxRow[]): OutboxRow[] {
  const batch: OutboxRow[] = [];
  let bytes = 32;
  for (const row of rows) {
    const size = JSON.stringify(toEnvelope(row)).length + 1;
    if (batch.length > 0 && bytes + size > SYNC_CONFIG.pushBytesBudget) break;
    batch.push(row);
    bytes += size;
    if (batch.length >= MAX_PUSH_MUTATIONS) break;
  }
  return batch;
}

async function pushAll(deps: CycleDeps): Promise<{ pushed: number; rejected: number }> {
  const { api, db, now, signal } = deps;
  let pushed = 0;
  let rejected = 0;
  for (let page = 0; page < SYNC_CONFIG.maxPages; page++) {
    const rows = await listOutbox(db, MAX_PUSH_MUTATIONS * 4);
    if (rows.length === 0) break;

    // Un delete de exercisePref o userSettings nunca sale del dispositivo: el servidor lo rechazaría.
    const forbidden = rows.filter((row) => row.op === 'delete' && NON_DELETABLE.has(row.entity));
    if (forbidden.length > 0) {
      await db.transaction('rw', db.outbox, db.rejected, async () => {
        await db.rejected.bulkPut(forbidden.map((row) => ({ mutationId: row.mutationId, entity: row.entity, id: row.id, code: 'VALIDATION_FAILED', at: now().toISOString() })));
        await ackOutbox(db, forbidden.map((row) => row.mutationId));
      });
      rejected += forbidden.length;
      continue;
    }

    const batch = takeBatch(rows);
    const response = await api.sync.push({ mutations: batch.map(toEnvelope) }, signal);
    const sent = new Map(batch.map((row) => [row.mutationId, row]));
    const confirmed: string[] = [];
    let repull = false;
    const rejectedRows: RejectedRow[] = [];
    for (const result of response.results) {
      const row = sent.get(result.mutationId);
      if (!row) continue;
      confirmed.push(result.mutationId);
      // Un delete «stale» o «duplicate» no justifica volver a bajar todo (descartar una sesión manda decenas).
      if ((result.status === 'stale' || result.status === 'duplicate') && row.op === 'upsert') repull = true;
      if (result.status === 'rejected') {
        rejectedRows.push({
          mutationId: row.mutationId,
          entity: row.entity,
          id: row.id,
          code: result.code ?? 'VALIDATION_FAILED',
          ...(result.details ? { details: result.details } : {}),
          ...(row.op === 'upsert' && row.data ? { data: row.data } : {}),
          at: now().toISOString(),
        });
      }
    }
    // Junto con la confirmación: si la app se cierra antes del pull, el próximo ciclo igual vuelve a bajar todo.
    await db.transaction('rw', db.outbox, db.rejected, db.syncState, async () => {
      if (rejectedRows.length > 0) await db.rejected.bulkPut(rejectedRows);
      await ackOutbox(db, confirmed);
      if (repull) await db.syncState.put({ key: 'cursor', value: 0 });
    });
    pushed += confirmed.length - rejectedRows.length;
    rejected += rejectedRows.length;
    // Sin confirmaciones no hay progreso: se corta para no repetir el mismo lote sin fin.
    if (confirmed.length === 0) break;
  }
  return { pushed, rejected };
}

/** Aplica una página de cambios y su cursor en una sola transacción. */
async function applyPage(db: UserDb, changes: readonly PullChange[], cursor: number): Promise<void> {
  await db.transaction(
    'rw',
    [db.customExercises, db.exercisePrefs, db.userSettings, db.routines, db.workouts, db.workoutExercises, db.workoutSets, db.outbox, db.syncState],
    async () => {
      for (const change of changes) {
        if (change.deleted) {
          await applyTombstone(db, change);
          continue;
        }
        // Un cambio local pendiente para el mismo id es más nuevo que lo que ya viajó: se enviará en el próximo push.
        if ((await db.outbox.where('id').equals(change.id).count()) > 0) continue;
        const data = change.data as never;
        switch (change.entity) {
          case 'customExercise': await db.customExercises.put(data); break;
          case 'exercisePref': await db.exercisePrefs.put(data); break;
          case 'userSettings': await db.userSettings.put({ ...(data as object), userId: change.id } as never); break;
          case 'routine': await db.routines.put(data); break;
          case 'workout': await db.workouts.put(data); break;
          case 'workoutExercise': await db.workoutExercises.put(data); break;
          case 'workoutSet': await db.workoutSets.put(data); break;
        }
      }
      await db.syncState.put({ key: 'cursor', value: cursor });
    },
  );
}

/** Una lápida gana a cualquier escritura. `exercisePref` y `userSettings` no se borran nunca. */
async function applyTombstone(db: UserDb, change: PullChange): Promise<void> {
  switch (change.entity) {
    case 'exercisePref':
    case 'userSettings':
      return;
    case 'customExercise': await db.customExercises.delete(change.id); return;
    case 'routine': await db.routines.delete(change.id); return;
    case 'workoutSet': await db.workoutSets.delete(change.id); return;
    case 'workoutExercise': {
      await db.workoutExercises.delete(change.id);
      await db.workoutSets.where('workoutExerciseId').equals(change.id).delete();
      return;
    }
    case 'workout': {
      const children = await db.workoutExercises.where('workoutId').equals(change.id).primaryKeys();
      await db.workouts.delete(change.id);
      await db.workoutExercises.bulkDelete(children);
      for (const id of children) await db.workoutSets.where('workoutExerciseId').equals(id).delete();
    }
  }
}

async function pullAll(deps: CycleDeps): Promise<number> {
  const { api, db, signal } = deps;
  let pulled = 0;
  let { cursor } = await readSyncState(db);
  let catalogVersion = 0;
  for (let page = 0; page < SYNC_CONFIG.maxPages; page++) {
    const pending = pendingForServer(await countPending(db));
    const response = await api.sync.pull({ cursor, pending }, signal);
    // Siempre el cursor del servidor: puede ser menor si el que enviamos superaba su secuencia.
    await applyPage(db, response.changes, response.cursor);
    pulled += response.changes.length;
    catalogVersion = Math.max(catalogVersion, response.catalogVersion);
    const advanced = response.cursor !== cursor;
    cursor = response.cursor;
    if (!response.hasMore || !advanced) break;
  }
  // Una vez por ciclo: con varias páginas, cada aviso lanzaba otra descarga del catálogo completo.
  if (catalogVersion > 0) await deps.onCatalogVersion?.(catalogVersion);
  return pulled;
}

/** Un ciclo completo. Lanza el `ApiError` del primer fallo; lo ya confirmado queda guardado. */
export async function runSyncCycle(deps: CycleDeps): Promise<CycleResult> {
  const { pushed, rejected } = await pushAll(deps);
  const pulled = await pullAll(deps);
  await deps.db.syncState.put({ key: 'lastSuccessAt', value: deps.now().toISOString() });
  return { pushed, rejected, pulled, cursor: (await readSyncState(deps.db)).cursor };
}

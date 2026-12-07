/** Interfaz del `outbox` para el motor de sincronización (16c): lee en orden, cuenta y confirma. */
import type { OutboxRow, UserDb } from './user-db.ts';

export function listOutbox(db: UserDb, limit = 500): Promise<OutboxRow[]> {
  return db.outbox.orderBy('seq').limit(limit).toArray();
}

export function countPending(db: UserDb): Promise<number> {
  return db.outbox.count();
}

/** Quita del outbox lo que el servidor confirmó (`applied`, `duplicate` o `stale`). */
export async function ackOutbox(db: UserDb, mutationIds: readonly string[]): Promise<void> {
  const ids = new Set(mutationIds);
  await db.outbox.where('mutationId').anyOf([...ids]).delete();
}

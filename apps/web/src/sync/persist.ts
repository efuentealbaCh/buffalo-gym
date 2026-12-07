/** Pide almacenamiento persistente una sola vez y guarda el resultado (RC-12, CA-31). */
import type { UserDb } from '../local-db/user-db.ts';

export async function requestPersistentStorage(db: UserDb, storage: Pick<StorageManager, 'persist'> | undefined = typeof navigator === 'undefined' ? undefined : navigator.storage): Promise<boolean | null> {
  try {
    const known = await db.syncState.get('persisted');
    if (known) return known.value === true;
    if (!storage?.persist) return null;
    const granted = await storage.persist();
    await db.syncState.put({ key: 'persisted', value: granted });
    return granted;
  } catch {
    return null;
  }
}

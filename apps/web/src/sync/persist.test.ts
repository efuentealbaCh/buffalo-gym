import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UserDb } from '../local-db/user-db.ts';
import { requestPersistentStorage } from './persist.ts';

let db: UserDb;
beforeEach(() => {
  db = new UserDb(`p-${Math.random()}`);
});

describe('almacenamiento persistente', () => {
  it('la primera vez lo pide y guarda el resultado; después no vuelve a pedirlo', async () => {
    const persist = vi.fn().mockResolvedValue(true);
    expect(await requestPersistentStorage(db, { persist })).toBe(true);
    expect(await requestPersistentStorage(db, { persist })).toBe(true);
    expect(persist).toHaveBeenCalledTimes(1);
    expect((await db.syncState.get('persisted'))?.value).toBe(true);
  });

  it('guarda también el rechazo', async () => {
    expect(await requestPersistentStorage(db, { persist: async () => false })).toBe(false);
    expect((await db.syncState.get('persisted'))?.value).toBe(false);
  });

  it('sin la API del navegador no hace nada ni falla', async () => {
    expect(await requestPersistentStorage(db, undefined)).toBeNull();
    expect(await db.syncState.get('persisted')).toBeUndefined();
  });
});

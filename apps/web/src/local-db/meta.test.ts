import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { clearMeta, openMetaDb, readMeta, writeMeta } from './meta.ts';

const USER = { id: '0b0f3a3e-5f4b-4a7e-9d51-1f3c2b7c9a10', username: 'ana', displayName: 'Ana', role: 'member' as const };
const LIMITS = { customExercises: 200, routines: 100, noteChars: 1000 };

beforeEach(async () => {
  await clearMeta();
});

describe('bg-meta', () => {
  it('sin datos devuelve null', async () => {
    expect(await readMeta()).toBeNull();
  });

  it('guarda y lee usuario actual, dispositivo y límites', async () => {
    await writeMeta({ currentUser: USER, deviceId: '2f6c1c3a-8d0e-4c1e-8a64-0d1c5b8f2e11', limits: LIMITS });
    expect(await readMeta()).toEqual({ currentUser: USER, deviceId: '2f6c1c3a-8d0e-4c1e-8a64-0d1c5b8f2e11', limits: LIMITS });
  });

  it('clearMeta borra todo (cerrar sesión)', async () => {
    await writeMeta({ currentUser: USER, deviceId: '2f6c1c3a-8d0e-4c1e-8a64-0d1c5b8f2e11', limits: LIMITS });
    await clearMeta();
    expect(await readMeta()).toBeNull();
  });

  it('no guarda la contraseña ni mustChangePassword: solo id, usuario, nombre y rol', async () => {
    await writeMeta({ currentUser: { ...USER, password: 'x' } as typeof USER, deviceId: '2f6c1c3a-8d0e-4c1e-8a64-0d1c5b8f2e11', limits: LIMITS });
    const stored = await readMeta();
    expect(Object.keys(stored?.currentUser ?? {}).sort()).toEqual(['displayName', 'id', 'role', 'username']);
  });

  it('usa la base IndexedDB «bg-meta»', async () => {
    const db = openMetaDb();
    expect(db.name).toBe('bg-meta');
  });
});

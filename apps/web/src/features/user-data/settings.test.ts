import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { listOutbox } from '../../local-db/outbox.ts';
import { UserDb } from '../../local-db/user-db.ts';
import type { WriteDeps } from '../../local-db/writes.ts';
import { NotSyncedError, readSettings, savePref, saveSettings } from './settings.ts';

const USER = '0b0f3a3e-5f4b-4a7e-9d51-1f3c2b7c9a10';
const EX = { id: '00000000-0000-4000-8000-000000000050', source: 'catalog' as const };
let db: UserDb;
let deps: WriteDeps;
let n: number;
const markSynced = () => db.syncState.put({ key: 'lastSuccessAt', value: '2026-12-06T11:00:00.000Z' });

beforeEach(async () => {
  db = new UserDb(`s-${Math.random()}`);
  await markSynced();
  n = 1;
  deps = { now: () => new Date('2026-12-06T12:00:00.000Z'), uuid: () => `00000000-0000-4000-8000-${String(9000 + n++).padStart(12, '0')}` };
});

describe('ajustes', () => {
  it('sin fila usa los valores por defecto: kg, oscuro, sin equipamiento', async () => {
    expect(await readSettings(db, USER)).toEqual({ weightUnit: 'kg', theme: 'dark', equipment: [], myGymEnabled: false });
  });

  it('cambiar la unidad guarda toda la fila y la encola como upsert con el userId', async () => {
    await saveSettings(db, deps, USER, { weightUnit: 'lb' }, 'light');
    expect(await readSettings(db, USER)).toEqual({ weightUnit: 'lb', theme: 'light', equipment: [], myGymEnabled: false });
    expect(await listOutbox(db)).toMatchObject([{ entity: 'userSettings', op: 'upsert', id: USER }]);
  });
});

describe('preferencias de ejercicio (CA-13, CA-14)', () => {
  it('favorito, nota y alias se guardan juntos', async () => {
    await savePref(db, deps, EX, { favorite: true });
    await savePref(db, deps, EX, { note: 'codos pegados', aliases: ['plano'] });
    expect(await db.exercisePrefs.get(EX.id)).toEqual({ exerciseId: EX.id, exerciseSource: 'catalog', favorite: true, note: 'codos pegados', aliases: ['plano'] });
  });

  it('quitar es un upsert con los valores por defecto, nunca un delete', async () => {
    await savePref(db, deps, EX, { favorite: true, note: 'x', aliases: ['y'] });
    await savePref(db, deps, EX, { favorite: false, note: null, aliases: [] });
    const outbox = await listOutbox(db);
    expect(outbox.map((m) => m.op)).toEqual(['upsert', 'upsert']);
    expect(outbox[1]?.data).toMatchObject({ favorite: false, note: null, aliases: [] });
  });
});

describe('escrituras simultáneas', () => {
  it('dos cambios de ajustes a la vez no se pisan (leer y escribir es atómico)', async () => {
    await Promise.all([saveSettings(db, deps, USER, { equipment: ['dumbbell'] }), saveSettings(db, deps, USER, { myGymEnabled: true })]);
    expect(await readSettings(db, USER)).toMatchObject({ equipment: ['dumbbell'], myGymEnabled: true });
  });
});

describe('antes del primer pull exitoso (B1)', () => {
  beforeEach(() => db.syncState.clear());

  it('no deja editar ajustes ni preferencias de un ejercicio del catálogo, y no encola nada', async () => {
    await expect(saveSettings(db, deps, USER, { weightUnit: 'lb' })).rejects.toBeInstanceOf(NotSyncedError);
    await expect(savePref(db, deps, EX, { favorite: true })).rejects.toBeInstanceOf(NotSyncedError);
    expect(await listOutbox(db)).toEqual([]);
    expect(await db.userSettings.count()).toBe(0);
  });

  it('un ejercicio propio sí admite preferencias: nace en este dispositivo', async () => {
    await savePref(db, deps, { id: '00000000-0000-4000-8000-000000000777', source: 'custom' }, { aliases: ['mío'] });
    expect(await listOutbox(db)).toHaveLength(1);
  });

  it('con un ciclo ya terminado funciona igual sin conexión: el dato queda en el dispositivo', async () => {
    await markSynced();
    await saveSettings(db, deps, USER, { weightUnit: 'lb' });
    expect((await readSettings(db, USER)).weightUnit).toBe('lb');
  });
});

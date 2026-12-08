/** Ajustes propios y preferencias por ejercicio (favorito, nota, alias): siempre upsert, nunca delete. */
import type { ExercisePrefData, ThemePrefValue, UserSettingsData } from './types.ts';
import type { UserDb } from '../../local-db/user-db.ts';
import { type WriteDeps, applyWrites, withWriteTx } from '../../local-db/writes.ts';

export const DEFAULT_SETTINGS: UserSettingsData = { weightUnit: 'kg', theme: 'dark', equipment: [], myGymEnabled: false };
export const DEFAULT_PREF = { favorite: false, note: null, aliases: [] } as const;

/**
 * Aún no hay un primer pull exitoso en este dispositivo: lo que se vea de ajustes y preferencias son valores por
 * defecto, no los del servidor. Editarlos ahora crearía una versión local «más nueva» que pisaría los reales (B1).
 */
export class NotSyncedError extends Error {
  constructor() {
    super('Aún no se sincroniza este dispositivo');
    this.name = 'NotSyncedError';
  }
}

/** Un ciclo de sincronización ya terminó bien al menos una vez (sigue siendo cierto sin conexión). */
export async function hasSyncedOnce(db: UserDb): Promise<boolean> {
  return typeof (await db.syncState.get('lastSuccessAt'))?.value === 'string';
}

async function assertSynced(db: UserDb) {
  if (!(await hasSyncedOnce(db))) throw new NotSyncedError();
}

export async function readSettings(db: UserDb, userId: string, theme: ThemePrefValue = 'dark'): Promise<UserSettingsData> {
  const row = await db.userSettings.get(userId);
  if (!row) return { ...DEFAULT_SETTINGS, theme };
  const { userId: _userId, ...settings } = row;
  return settings;
}

export async function saveSettings(
  db: UserDb,
  deps: WriteDeps,
  userId: string,
  patch: Partial<UserSettingsData>,
  theme: ThemePrefValue = 'dark',
): Promise<void> {
  await withWriteTx(db, async () => {
    await assertSynced(db);
    const next = { ...(await readSettings(db, userId, theme)), ...patch };
    await applyWrites(db, deps, [{ entity: 'userSettings', op: 'upsert', id: userId, data: next }]);
  });
}

/** Cambia la preferencia de un ejercicio. «Quitar» es volver a los valores por defecto (upsert), jamás un delete. */
export async function savePref(
  db: UserDb,
  deps: WriteDeps,
  exercise: { id: string; source: 'catalog' | 'custom' },
  patch: Partial<Pick<ExercisePrefData, 'favorite' | 'note' | 'aliases'>>,
): Promise<void> {
  await withWriteTx(db, async () => {
    // Un ejercicio propio nace en este dispositivo: el servidor no tiene nada que pisar.
    if (exercise.source === 'catalog') await assertSynced(db);
    const current = await db.exercisePrefs.get(exercise.id);
    await applyWrites(db, deps, [
      {
        entity: 'exercisePref',
        op: 'upsert',
        data: { ...DEFAULT_PREF, aliases: [], ...current, ...patch, exerciseId: exercise.id, exerciseSource: exercise.source },
      },
    ]);
  });
}

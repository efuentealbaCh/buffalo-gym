/** Ajustes propios y preferencias por ejercicio (favorito, nota, alias): siempre upsert, nunca delete. */
import type { ExercisePrefData, ThemePrefValue, UserSettingsData } from './types.ts';
import type { UserDb } from '../../local-db/user-db.ts';
import { type WriteDeps, applyWrites, withWriteTx } from '../../local-db/writes.ts';

export const DEFAULT_SETTINGS: UserSettingsData = { weightUnit: 'kg', theme: 'dark', equipment: [], myGymEnabled: false };
export const DEFAULT_PREF = { favorite: false, note: null, aliases: [] } as const;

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

import type { UserSettingsData } from '@app/shared';
import { useLiveQuery } from 'dexie-react-hooks';
import { useCallback } from 'react';
import { useTheme } from '../theme/ThemeProvider.tsx';
import { useUserData } from './UserData.tsx';
import { DEFAULT_SETTINGS, NotSyncedError, hasSyncedOnce, saveSettings } from './settings.ts';

/** Ajustes propios (unidad, equipamiento, «Mi gimnasio»), reactivos desde IndexedDB. */
export function useSettings() {
  const { db, deps, userId } = useUserData();
  const { pref: theme } = useTheme();
  const row = useLiveQuery(async () => (await db.userSettings.get(userId)) ?? null, [db, userId]);
  const settings: UserSettingsData = row ? { weightUnit: row.weightUnit, theme: row.theme, equipment: row.equipment, myGymEnabled: row.myGymEnabled } : { ...DEFAULT_SETTINGS, theme };
  const update = useCallback(
    async (patch: Partial<UserSettingsData>) => {
      try {
        await saveSettings(db, deps, userId, patch, theme);
      } catch (error) {
        // Sin primer pull exitoso los controles ya van desactivados; esto solo cubre la carrera con el primer render.
        if (!(error instanceof NotSyncedError)) throw error;
      }
    },
    [db, deps, userId, theme],
  );
  return { settings, loading: row === undefined, update, locked: useFirstSyncPending() !== false };
}

/** `true` mientras este dispositivo no terminó su primer ciclo de sincronización (B1); `undefined` mientras se lee (se trata como bloqueado). */
export function useFirstSyncPending(): boolean | undefined {
  const { db } = useUserData();
  const synced = useLiveQuery(() => hasSyncedOnce(db), [db]);
  return synced === undefined ? undefined : !synced;
}

import type { UserSettingsData } from '@app/shared';
import { useLiveQuery } from 'dexie-react-hooks';
import { useCallback } from 'react';
import { useTheme } from '../theme/ThemeProvider.tsx';
import { useUserData } from './UserData.tsx';
import { DEFAULT_SETTINGS, saveSettings } from './settings.ts';

/** Ajustes propios (unidad, equipamiento, «Mi gimnasio»), reactivos desde IndexedDB. */
export function useSettings() {
  const { db, deps, userId } = useUserData();
  const { pref: theme } = useTheme();
  const row = useLiveQuery(async () => (await db.userSettings.get(userId)) ?? null, [db, userId]);
  const settings: UserSettingsData = row ? { weightUnit: row.weightUnit, theme: row.theme, equipment: row.equipment, myGymEnabled: row.myGymEnabled } : { ...DEFAULT_SETTINGS, theme };
  const update = useCallback((patch: Partial<UserSettingsData>) => saveSettings(db, deps, userId, patch, theme), [db, deps, userId, theme]);
  return { settings, loading: row === undefined, update };
}

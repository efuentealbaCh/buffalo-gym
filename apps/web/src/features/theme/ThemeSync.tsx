import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useRef } from 'react';
import { useUserData } from '../user-data/UserData.tsx';
import { useTheme } from './ThemeProvider.tsx';

/**
 * El tema vive en los ajustes del usuario (`userSettings.theme`) y viaja con la sincronización: si otro
 * dispositivo lo cambió, aquí se aplica. Sin fila de ajustes manda la preferencia local del dispositivo.
 */
export function ThemeSync() {
  const { db, userId } = useUserData();
  const { pref, setPref } = useTheme();
  const stored = useLiveQuery(async () => (await db.userSettings.get(userId))?.theme ?? null, [db, userId]);
  const current = useRef(pref);
  current.current = pref;
  useEffect(() => {
    if (stored && stored !== current.current) setPref(stored);
  }, [stored, setPref]);
  return null;
}

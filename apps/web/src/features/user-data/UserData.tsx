/** Acceso a IndexedDB del usuario con sesión (`bg-user-<id>`) y a sus escrituras con outbox. */
import { type ReactNode, createContext, useContext, useMemo } from 'react';
import { type UserDb, openUserDb } from '../../local-db/user-db.ts';
import { type WriteDeps, defaultWriteDeps } from '../../local-db/writes.ts';
import { useSession } from '../auth/session.tsx';

export interface UserDataValue {
  db: UserDb;
  deps: WriteDeps;
  userId: string;
  limits: { customExercises: number; routines: number; noteChars: number };
}

const DEFAULT_LIMITS = { customExercises: 200, routines: 100, noteChars: 1000 };

/** Se exporta para que las pruebas inyecten una base y un reloj propios. */
export const UserDataContext = createContext<UserDataValue | null>(null);

export function UserDataProvider({ children }: { children: ReactNode }) {
  const { user, limits } = useSession();
  const userId = user?.id ?? null;
  const value = useMemo<UserDataValue | null>(
    () => (userId ? { db: openUserDb(userId), deps: defaultWriteDeps, userId, limits: limits ?? DEFAULT_LIMITS } : null),
    [userId, limits],
  );
  if (!value) return null;
  return <UserDataContext.Provider value={value}>{children}</UserDataContext.Provider>;
}

export function useUserData(): UserDataValue {
  const ctx = useContext(UserDataContext);
  if (!ctx) throw new Error('useUserData requiere UserDataProvider');
  return ctx;
}

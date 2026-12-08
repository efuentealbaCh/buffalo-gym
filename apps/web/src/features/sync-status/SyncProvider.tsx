/** Motor de sincronización de la sesión: una instancia por usuario, ligada a su IndexedDB. */
import { type ReactNode, createContext, useContext, useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { openCatalogDb, readCatalogVersion } from '../../local-db/catalog-db.ts';
import { readMeta } from '../../local-db/meta.ts';
import { createSyncController, type SyncSnapshot } from '../../sync/controller.ts';
import { requestPersistentStorage } from '../../sync/persist.ts';
import { useApi, useSession } from '../auth/session.tsx';
import { useCatalog } from '../catalog/CatalogProvider.tsx';
import { useUserData } from '../user-data/UserData.tsx';

export interface SyncValue extends SyncSnapshot {
  syncNow: () => Promise<void>;
}

export const SyncContext = createContext<SyncValue | null>(null);

export function SyncProvider({ children }: { children: ReactNode }) {
  const api = useApi();
  const { db, userId } = useUserData();
  const { refresh } = useSession();
  const refreshSession = useRef(refresh);
  refreshSession.current = refresh;
  const catalog = useCatalog();
  const retryCatalog = useRef(catalog.retry);
  retryCatalog.current = catalog.retry;

  const controller = useMemo(
    () =>
      createSyncController({
        api,
        db,
        // Otra pestaña pudo cambiar de cuenta: la cookie manda, y esta base debe ser de la misma persona (A1).
        // Sin respaldo (cerraron sesión en otra pestaña o IndexedDB no disponible) no hay con qué comparar: lo cubre el cierre de la base.
        currentUserId: async () => (await readMeta())?.currentUser.id ?? userId,
        expectedUserId: userId,
        onUserMismatch: () => void refreshSession.current(),
        // El servidor tiene un catálogo más nuevo (o el primero): se descarga con ETag.
        onCatalogVersion: async (version) => {
          if (version > (await readCatalogVersion(openCatalogDb()))) retryCatalog.current();
        },
      }),
    [api, db, userId],
  );

  useEffect(() => controller.start(), [controller]);
  useEffect(() => {
    void requestPersistentStorage(db);
  }, [db]);

  const snapshot = useSyncExternalStore(controller.subscribe, controller.getSnapshot);
  const value = useMemo<SyncValue>(() => ({ ...snapshot, syncNow: controller.syncNow }), [snapshot, controller]);
  return <SyncContext.Provider value={value}>{children}</SyncContext.Provider>;
}

export function useSync(): SyncValue {
  const ctx = useContext(SyncContext);
  if (!ctx) throw new Error('useSync requiere SyncProvider');
  return ctx;
}

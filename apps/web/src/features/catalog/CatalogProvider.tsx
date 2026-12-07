/** Catálogo común del dispositivo: lo muestra desde `bg-catalog` al instante y lo actualiza en segundo plano con la red. */
import type { CatalogExercise } from '@app/shared';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ReactNode, createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { type CatalogDb, type CatalogSourceRow, openCatalogDb } from '../../local-db/catalog-db.ts';
import { useApi } from '../auth/session.tsx';
import { refreshCatalog } from './catalog-load.ts';

export type CatalogStatus = 'loading' | 'ready' | 'none' | 'failed' | 'offline';

export interface CatalogValue {
  /** `undefined` mientras se lee la base local. */
  exercises: CatalogExercise[] | undefined;
  sources: CatalogSourceRow[];
  status: CatalogStatus;
  retry: () => void;
}

export const CatalogContext = createContext<CatalogValue | null>(null);

export function CatalogProvider({ children, db: dbOverride }: { children: ReactNode; db?: CatalogDb }) {
  const api = useApi();
  const db = useMemo(() => dbOverride ?? openCatalogDb(), [dbOverride]);
  const [status, setStatus] = useState<CatalogStatus>('loading');
  const alive = useRef(true);
  const exercises = useLiveQuery(() => db.exercises.toArray(), [db]);
  const sources = useLiveQuery(() => db.sources.toArray(), [db]) ?? [];

  const load = useCallback(async () => {
    setStatus('loading');
    const result = await refreshCatalog(api, db);
    if (!alive.current) return;
    if (result.kind === 'updated' || result.kind === 'unchanged') setStatus('ready');
    else if (result.kind === 'none') setStatus('none');
    else setStatus(result.offline ? 'offline' : 'failed');
  }, [api, db]);

  useEffect(() => {
    alive.current = true;
    void load();
    return () => {
      alive.current = false;
    };
  }, [load]);

  const value = useMemo<CatalogValue>(() => ({ exercises, sources, status, retry: () => void load() }), [exercises, sources, status, load]);
  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog(): CatalogValue {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error('useCatalog requiere CatalogProvider');
  return ctx;
}

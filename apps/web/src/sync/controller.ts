/**
 * Cuándo sincronizar (ADR 0006): al abrir y al volver a ver la app, al volver la red, 2 s después de escribir
 * (como mucho un ciclo cada 10 s) y cada 5 min mientras la app está visible. Si falla, reintenta con backoff
 * exponencial hasta 5 min. Un solo ciclo a la vez: en la pestaña y, con `navigator.locks`, entre pestañas.
 */
import { liveQuery } from 'dexie';
import { ApiError, type ApiErrorCode } from '../api/client.ts';
import type { UserDb } from '../local-db/user-db.ts';
import { SYNC_CONFIG, backoffDelay } from './config.ts';
import { type SyncApi, readSyncState, runSyncCycle } from './engine.ts';

export type SyncStatus = 'synced' | 'syncing' | 'pending' | 'offline' | 'error' | 'expired';

export interface SyncSnapshot {
  status: SyncStatus;
  /** Cambios locales sin confirmar. */
  pending: number;
  /** Cambios que el servidor rechazó y siguen sin revisar. */
  rejected: number;
  lastSuccessAt: string | null;
  /** Hay pendientes y hace más de 7 días que no se sincroniza (CA-31). */
  stale: boolean;
}

export interface ControllerDeps {
  api: SyncApi;
  db: UserDb;
  onCatalogVersion?: (version: number) => void | Promise<void>;
  now?: () => Date;
  isOnline?: () => boolean;
  isVisible?: () => boolean;
  config?: Partial<typeof SYNC_CONFIG>;
  /**
   * Usuario de la sesión del navegador (cookie), leído antes de cada ciclo, y el dueño de esta base. Si no
   * coinciden (otra pestaña cambió de cuenta) no se sincroniza: la cookie de B nunca se usa con la base de A.
   */
  currentUserId?: () => Promise<string | null>;
  expectedUserId?: string;
  onUserMismatch?: () => void;
}

export interface SyncController {
  start: () => () => void;
  /** Sincroniza ya (botón «Reintentar»): olvida el backoff. Nunca lanza. */
  syncNow: () => Promise<void>;
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => SyncSnapshot;
}

type LockManagerLike = { request: (name: string, options: { ifAvailable: boolean }, callback: (lock: unknown) => Promise<void>) => Promise<void> };

export function createSyncController(deps: ControllerDeps): SyncController {
  const { db } = deps;
  const cfg = { ...SYNC_CONFIG, ...deps.config };
  const now = deps.now ?? (() => new Date());
  const isOnline = deps.isOnline ?? (() => (typeof navigator === 'undefined' ? true : navigator.onLine));
  const isVisible = deps.isVisible ?? (() => typeof document === 'undefined' || document.visibilityState !== 'hidden');

  let counts = { pending: 0, rejected: 0 };
  let lastSuccessAt: string | null = null;
  let running: Promise<void> | null = null;
  let error: ApiErrorCode | null = null;
  let failures = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let lastCycleAt = Number.NEGATIVE_INFINITY;
  let started = false;
  /** Ya terminó el primer ciclo: hasta entonces no se puede decir «sincronizado». */
  let settled = false;
  const listeners = new Set<() => void>();

  const compute = (): SyncSnapshot => {
    const stale = counts.pending > 0 && lastSuccessAt !== null && now().getTime() - Date.parse(lastSuccessAt) > cfg.staleDays * 86_400_000;
    let status: SyncStatus;
    if (error === 'UNAUTHENTICATED') status = 'expired';
    else if (!isOnline() || error === 'NETWORK') status = running ? 'syncing' : 'offline';
    else if (running || !settled) status = 'syncing';
    else if (error) status = 'error';
    else status = counts.pending > 0 ? 'pending' : 'synced';
    return { status, ...counts, lastSuccessAt, stale };
  };
  let snapshot = compute();
  const emit = () => {
    const next = compute();
    if (next.status === snapshot.status && next.pending === snapshot.pending && next.rejected === snapshot.rejected && next.lastSuccessAt === snapshot.lastSuccessAt && next.stale === snapshot.stale) return;
    snapshot = next;
    for (const listener of listeners) listener();
  };

  const schedule = (delayMs: number) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      void cycle();
    }, Math.max(0, delayMs));
  };

  const withTimeout = <T>(call: (signal: AbortSignal) => Promise<T>): Promise<T> => {
    const controller = new AbortController();
    const handle = setTimeout(() => controller.abort(), cfg.requestTimeoutMs);
    return call(controller.signal).finally(() => clearTimeout(handle));
  };
  const timedApi: SyncApi = {
    sync: {
      push: (req) => withTimeout((signal) => deps.api.sync.push(req, signal)),
      pull: (query) => withTimeout((signal) => deps.api.sync.pull(query, signal)),
    },
  };

  async function runLocked(): Promise<void> {
    const locks = typeof navigator === 'undefined' ? undefined : (navigator as Navigator & { locks?: LockManagerLike }).locks;
    const work = async () => {
      await runSyncCycle({ api: timedApi, db, now, ...(deps.onCatalogVersion ? { onCatalogVersion: deps.onCatalogVersion } : {}) });
    };
    if (!locks) return work();
    // Otra pestaña ya está sincronizando esta base: no se repite el ciclo.
    return locks.request(`bg-sync:${db.name}`, { ifAvailable: true }, async (lock) => {
      if (lock) await work();
    });
  }

  async function refreshState() {
    const [pending, rejected, state] = await Promise.all([db.outbox.count(), db.rejected.count(), readSyncState(db)]);
    counts = { pending, rejected };
    lastSuccessAt = state.lastSuccessAt;
    emit();
  }

  function cycle(): Promise<void> {
    if (running) return running;
    if (!started) return Promise.resolve();
    if (!isOnline()) {
      emit();
      return Promise.resolve();
    }
    lastCycleAt = now().getTime();
    running = (async () => {
      if (deps.currentUserId && deps.expectedUserId !== undefined) {
        const current = await deps.currentUserId().catch(() => deps.expectedUserId ?? null);
        if (current !== deps.expectedUserId) {
          error = 'UNAUTHENTICATED';
          deps.onUserMismatch?.();
          running = null;
          settled = true;
          emit();
          return;
        }
      }
      // Lo escrito después de este punto no va en este ciclo: necesita otro.
      const lastSeq = (await db.outbox.orderBy('seq').last().catch(() => undefined))?.seq ?? 0;
      try {
        await runLocked();
        error = null;
        failures = 0;
        if (isVisible()) schedule(cfg.periodicMs);
      } catch (caught) {
        const code: ApiErrorCode = caught instanceof ApiError ? caught.code : 'NETWORK';
        error = code;
        failures += 1;
        if (code !== 'UNAUTHENTICATED') {
          const retryAfter = caught instanceof ApiError && caught.retryAfter ? caught.retryAfter * 1000 : 0;
          schedule(Math.max(backoffDelay(failures), retryAfter));
        }
      } finally {
        running = null;
        settled = true;
        await refreshState().catch(() => undefined);
        if (error === null && (await db.outbox.where('seq').above(lastSeq).count().catch(() => 0)) > 0) schedule(cfg.writeDebounceMs);
      }
    })();
    emit();
    return running;
  }

  const onOnline = () => {
    failures = 0;
    error = error === 'NETWORK' ? null : error;
    emit();
    schedule(0);
  };
  const onOffline = () => emit();
  const onVisible = () => {
    if (isVisible() && error !== 'UNAUTHENTICATED') schedule(0);
  };

  return {
    start() {
      started = true;
      let previousPending: number | null = null;
      const subscription = liveQuery(async () => ({ pending: await db.outbox.count(), rejected: await db.rejected.count(), state: await readSyncState(db) })).subscribe({
        next: ({ pending, rejected, state }) => {
          counts = { pending, rejected };
          lastSuccessAt = state.lastSuccessAt;
          // Una escritura nueva: se agrupa y se envía 2 s después, sin pasar de un ciclo cada 10 s.
          if (previousPending !== null && pending > previousPending && error !== 'UNAUTHENTICATED') {
            if (!running) schedule(Math.max(cfg.writeDebounceMs, cfg.minCycleGapMs - (now().getTime() - lastCycleAt)));
          }
          previousPending = pending;
          emit();
        },
        error: () => undefined,
      });
      window.addEventListener('online', onOnline);
      window.addEventListener('offline', onOffline);
      document.addEventListener('visibilitychange', onVisible);
      void cycle();
      return () => {
        started = false;
        subscription.unsubscribe();
        if (timer) clearTimeout(timer);
        timer = null;
        window.removeEventListener('online', onOnline);
        window.removeEventListener('offline', onOffline);
        document.removeEventListener('visibilitychange', onVisible);
      };
    },
    async syncNow() {
      failures = 0;
      if (error !== 'UNAUTHENTICATED') error = null;
      if (timer) clearTimeout(timer);
      timer = null;
      await cycle();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSnapshot: () => snapshot,
  };
}

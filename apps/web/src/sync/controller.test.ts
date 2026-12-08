import 'fake-indexeddb/auto';
import type { PullResponse, PushResponse } from '@app/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/client.ts';
import { savePref } from '../features/user-data/settings.ts';
import { UserDb } from '../local-db/user-db.ts';
import type { WriteDeps } from '../local-db/writes.ts';
import { type SyncController, createSyncController } from './controller.ts';
import type { SyncApi } from './engine.ts';

const EX = { id: '00000000-0000-4000-8000-000000000050', source: 'catalog' as const };
let db: UserDb;
let deps: WriteDeps;
let online: boolean;
let stop: (() => void) | null;
let clock: number;
let n: number;
let failNext: (ApiError | null)[];

const nowFn = () => new Date(clock + Date.now() - realStart);
const realStart = Date.now();

function makeApi() {
  const calls: string[] = [];
  const api: SyncApi = {
    sync: {
      push: async (req) => {
        calls.push(`push:${req.mutations.length}`);
        const failure = failNext.shift();
        if (failure) throw failure;
        return { results: req.mutations.map((m) => ({ mutationId: m.mutationId, status: 'applied' as const })) } satisfies PushResponse;
      },
      pull: async (q) => {
        calls.push('pull');
        return { changes: [], cursor: q.cursor, hasMore: false, catalogVersion: 0 } satisfies PullResponse;
      },
    },
  };
  return { api, calls };
}

function build(api: SyncApi): SyncController {
  return createSyncController({ api, db, now: nowFn, isOnline: () => online, isVisible: () => true });
}

async function flush(ms = 0) {
  await vi.advanceTimersByTimeAsync(ms);
  // Deja correr las promesas de fake-indexeddb.
  for (let i = 0; i < 20; i++) await vi.advanceTimersByTimeAsync(0);
}

beforeEach(async () => {
  db = new UserDb(`c-${Math.random()}`);
  // Un dispositivo que ya sincronizó una vez: puede editar ajustes y preferencias (B1).
  await db.syncState.put({ key: 'lastSuccessAt', value: '2026-12-07T11:00:00.000Z' });
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  n = 1;
  clock = Date.parse('2026-12-07T12:00:00.000Z');
  online = true;
  failNext = [];
  stop = null;
  deps = { now: () => new Date(clock), uuid: () => `00000000-0000-4000-8000-${String(9000 + n++).padStart(12, '0')}` };
});
afterEach(() => {
  stop?.();
  vi.useRealTimers();
});

describe('controlador de sincronización', () => {
  it('si la sesión del navegador es de otra persona que la de la base, no hace pull ni push y avisa (A1)', async () => {
    await savePref(db, deps, EX, { favorite: true });
    const { api, calls } = makeApi();
    const mismatches: string[] = [];
    const controller = createSyncController({
      api,
      db,
      now: nowFn,
      isOnline: () => online,
      isVisible: () => true,
      currentUserId: async () => 'otra-persona',
      expectedUserId: 'esta-persona',
      onUserMismatch: () => mismatches.push('mismatch'),
    });
    stop = controller.start();
    await flush();
    expect(calls).toEqual([]);
    expect(mismatches).toEqual(['mismatch']);
    expect(controller.getSnapshot().status).toBe('expired');
  });

  it('si la sesión coincide con la base sincroniza con normalidad (A1)', async () => {
    await savePref(db, deps, EX, { favorite: true });
    const { api, calls } = makeApi();
    const controller = createSyncController({
      api,
      db,
      now: nowFn,
      isOnline: () => online,
      isVisible: () => true,
      currentUserId: async () => 'esta-persona',
      expectedUserId: 'esta-persona',
    });
    stop = controller.start();
    await flush();
    expect(calls).toEqual(['push:1', 'pull']);
  });

  it('al abrir sincroniza lo pendiente y queda «sincronizado»', async () => {
    await savePref(db, deps, EX, { favorite: true });
    const { api, calls } = makeApi();
    const controller = build(api);
    stop = controller.start();
    await flush();
    expect(calls).toEqual(['push:1', 'pull']);
    expect(controller.getSnapshot()).toMatchObject({ status: 'synced', pending: 0 });
    expect(controller.getSnapshot().lastSuccessAt).not.toBeNull();
  });

  it('sin conexión no llama a la API, muestra «sin conexión» con el contador, y al volver la red sincroniza', async () => {
    online = false;
    await savePref(db, deps, EX, { favorite: true });
    const { api, calls } = makeApi();
    const controller = build(api);
    stop = controller.start();
    await flush();
    expect(calls).toEqual([]);
    expect(controller.getSnapshot()).toMatchObject({ status: 'offline', pending: 1 });
    online = true;
    window.dispatchEvent(new Event('online'));
    await flush();
    expect(calls).toEqual(['push:1', 'pull']);
    expect(controller.getSnapshot()).toMatchObject({ status: 'synced', pending: 0 });
  });

  it('un fallo de red reintenta con backoff exponencial: 5 s, luego 10 s', async () => {
    await savePref(db, deps, EX, { favorite: true });
    failNext = [new ApiError('NETWORK', 0), new ApiError('NETWORK', 0)];
    const { api, calls } = makeApi();
    const controller = build(api);
    stop = controller.start();
    await flush();
    expect(calls).toEqual(['push:1']);
    expect(controller.getSnapshot().status).toBe('offline');
    await flush(4_900);
    expect(calls).toEqual(['push:1']);
    await flush(200);
    expect(calls).toEqual(['push:1', 'push:1']);
    await flush(9_000);
    expect(calls).toEqual(['push:1', 'push:1']);
    await flush(1_500);
    expect(calls).toEqual(['push:1', 'push:1', 'push:1', 'pull']);
    expect(controller.getSnapshot().status).toBe('synced');
  });

  it('el backoff no pasa de 5 minutos', async () => {
    await savePref(db, deps, EX, { favorite: true });
    failNext = Array.from({ length: 12 }, () => new ApiError('INTERNAL', 500));
    const { api, calls } = makeApi();
    stop = build(api).start();
    await flush();
    for (let i = 0; i < 40; i++) await flush(15_000);
    // 5, 10, 20, 40, 80, 160 s y luego tope de 300 s: en 10 min caben ocho intentos como mucho.
    expect(calls.length).toBeGreaterThanOrEqual(7);
    expect(calls.length).toBeLessThanOrEqual(9);
  });

  it('un error del servidor deja el estado «error» y «Reintentar» (syncNow) lo resuelve de inmediato', async () => {
    await savePref(db, deps, EX, { favorite: true });
    failNext = [new ApiError('INTERNAL', 500)];
    const { api } = makeApi();
    const controller = build(api);
    stop = controller.start();
    await flush();
    expect(controller.getSnapshot().status).toBe('error');
    await controller.syncNow();
    await flush();
    expect(controller.getSnapshot()).toMatchObject({ status: 'synced', pending: 0 });
  });

  it('una sesión caída deja «expired», conserva los pendientes y no reintenta', async () => {
    await savePref(db, deps, EX, { favorite: true });
    failNext = [new ApiError('UNAUTHENTICATED', 401)];
    const { api, calls } = makeApi();
    const controller = build(api);
    stop = controller.start();
    await flush();
    await flush(10 * 60_000);
    expect(calls).toEqual(['push:1']);
    expect(controller.getSnapshot()).toMatchObject({ status: 'expired', pending: 1 });
  });

  it('respeta el Retry-After de un 429', async () => {
    await savePref(db, deps, EX, { favorite: true });
    failNext = [new ApiError('RATE_LIMITED', 429, undefined, 60)];
    const { api, calls } = makeApi();
    stop = build(api).start();
    await flush();
    await flush(30_000);
    expect(calls).toEqual(['push:1']);
    await flush(31_000);
    expect(calls.length).toBeGreaterThan(1);
  });

  it('una escritura se envía 2 s después, agrupada', async () => {
    const { api, calls } = makeApi();
    const controller = build(api);
    stop = controller.start();
    await flush();
    calls.length = 0;
    await savePref(db, deps, EX, { favorite: true });
    await savePref(db, deps, EX, { note: 'x' });
    await flush(1_500);
    expect(calls).toEqual([]);
    expect(controller.getSnapshot()).toMatchObject({ status: 'pending', pending: 2 });
    // Un ciclo como máximo cada 10 s: el reloj de la prueba no avanza, así que se espera ese tope.
    await flush(10_000);
    expect(calls).toEqual(['push:2', 'pull']);
  });

  it('una escritura mientras corre un ciclo no se queda esperando al ciclo de 5 minutos', async () => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => (release = resolve));
    const { api, calls } = makeApi();
    let first = true;
    const slow: SyncApi = {
      sync: {
        push: api.sync.push,
        pull: async (query, signal) => {
          if (first) {
            first = false;
            await gate;
          }
          return api.sync.pull(query, signal);
        },
      },
    };
    stop = build(slow).start();
    await flush();
    await savePref(db, deps, EX, { favorite: true });
    await flush(100);
    release();
    await flush();
    expect(calls).not.toContain('push:1');
    await flush(2_100);
    expect(calls).toContain('push:1');
  });

  it('sincroniza cada 5 minutos mientras la app está visible', async () => {
    const { api, calls } = makeApi();
    stop = build(api).start();
    await flush();
    expect(calls).toEqual(['pull']);
    await flush(5 * 60_000 + 100);
    expect(calls).toEqual(['pull', 'pull']);
  });

  it('al volver a ver la app (visibilitychange) sincroniza', async () => {
    const { api, calls } = makeApi();
    stop = build(api).start();
    await flush();
    calls.length = 0;
    document.dispatchEvent(new Event('visibilitychange'));
    await flush();
    expect(calls).toEqual(['pull']);
  });

  it('dos peticiones de sincronizar a la vez comparten un solo ciclo', async () => {
    await savePref(db, deps, EX, { favorite: true });
    const { api, calls } = makeApi();
    const controller = build(api);
    stop = controller.start();
    await Promise.all([controller.syncNow(), controller.syncNow()]);
    await flush();
    expect(calls.filter((c) => c.startsWith('push'))).toHaveLength(1);
  });

  it('marca como atrasado (más de 7 días) solo si hay pendientes', async () => {
    await db.syncState.put({ key: 'lastSuccessAt', value: new Date(clock - 8 * 86_400_000).toISOString() });
    await savePref(db, deps, EX, { favorite: true });
    online = false;
    const { api } = makeApi();
    const controller = build(api);
    stop = controller.start();
    await flush();
    expect(controller.getSnapshot()).toMatchObject({ status: 'offline', stale: true, pending: 1 });
  });
});

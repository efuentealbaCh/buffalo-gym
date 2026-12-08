import 'fake-indexeddb/auto';
import { MAX_PENDING_COUNT, MAX_PUSH_MUTATIONS, type PullResponse, type PushRequest, type PushResponse } from '@app/shared';
import { beforeEach, describe, expect, it } from 'vitest';
import { ApiError } from '../api/client.ts';
import { listOutbox } from '../local-db/outbox.ts';
import { UserDb } from '../local-db/user-db.ts';
import type { WriteDeps } from '../local-db/writes.ts';
import { savePref, saveSettings } from '../features/user-data/settings.ts';
import { type SyncApi, pendingForServer, readSyncState, runSyncCycle } from './engine.ts';

const USER = '0b0f3a3e-5f4b-4a7e-9d51-1f3c2b7c9a10';
const EX = { id: '00000000-0000-4000-8000-000000000050', source: 'catalog' as const };
const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const NOW = new Date('2026-12-07T12:00:00.000Z');

let db: UserDb;
let deps: WriteDeps;
let n: number;

beforeEach(async () => {
  db = new UserDb(`e-${Math.random()}`);
  await db.syncState.put({ key: 'lastSuccessAt', value: '2026-12-07T11:00:00.000Z' });
  n = 1;
  deps = { now: () => NOW, uuid: () => uid(9000 + n++) };
});

interface FakeServer {
  api: SyncApi;
  pushes: PushRequest[];
  pulls: { cursor: number; limit?: number | undefined; pending?: number | undefined }[];
}

function fakeServer(options: {
  push?: (req: PushRequest) => PushResponse | Promise<PushResponse>;
  pull?: (query: { cursor: number }) => PullResponse | Promise<PullResponse>;
} = {}): FakeServer {
  const pushes: PushRequest[] = [];
  const pulls: FakeServer['pulls'] = [];
  const allApplied = (req: PushRequest): PushResponse => ({ results: req.mutations.map((m) => ({ mutationId: m.mutationId, status: 'applied' as const })) });
  const empty = (cursor: number): PullResponse => ({ changes: [], cursor, hasMore: false, catalogVersion: 0 });
  return {
    pushes,
    pulls,
    api: {
      sync: {
        push: async (req) => {
          pushes.push(req);
          return (options.push ?? allApplied)(req);
        },
        pull: async (query) => {
          pulls.push(query);
          return (options.pull ?? ((q) => empty(q.cursor)))(query);
        },
      },
    },
  };
}

const run = (server: FakeServer) => runSyncCycle({ api: server.api, db, now: () => NOW });

describe('push', () => {
  it('envía las mutaciones en orden y quita del outbox lo aplicado, duplicado u obsoleto', async () => {
    await saveSettings(db, deps, USER, { weightUnit: 'lb' });
    await savePref(db, deps, EX, { favorite: true });
    await savePref(db, deps, EX, { note: 'x' });
    const ids = (await listOutbox(db)).map((m) => m.mutationId);
    const server = fakeServer({
      push: (req) => ({
        results: [
          { mutationId: req.mutations[0]!.mutationId, status: 'applied' },
          { mutationId: req.mutations[1]!.mutationId, status: 'duplicate' },
          { mutationId: req.mutations[2]!.mutationId, status: 'stale' },
        ],
      }),
    });
    await run(server);
    expect(server.pushes[0]!.mutations.map((m) => m.mutationId)).toEqual(ids);
    expect(await listOutbox(db)).toEqual([]);
  });

  it('lo rechazado pasa a «rejected» con su código y detalles, y sale del outbox (nunca se pierde en silencio)', async () => {
    await savePref(db, deps, EX, { favorite: true });
    const [mutation] = await listOutbox(db);
    const server = fakeServer({
      push: () => ({ results: [{ mutationId: mutation!.mutationId, status: 'rejected', code: 'LIMIT_EXCEEDED', details: { limit: 'customExercises', max: 200 } }] }),
    });
    const result = await run(server);
    expect(await listOutbox(db)).toEqual([]);
    expect(await db.rejected.toArray()).toEqual([
      { mutationId: mutation!.mutationId, entity: 'exercisePref', id: EX.id, code: 'LIMIT_EXCEEDED', details: { limit: 'customExercises', max: 200 }, data: mutation!.data, at: NOW.toISOString() },
    ]);
    expect(result.rejected).toBe(1);
  });

  it('conserva en el outbox lo que el servidor no contestó', async () => {
    await savePref(db, deps, EX, { favorite: true });
    await saveSettings(db, deps, USER, { weightUnit: 'lb' });
    const [first] = await listOutbox(db);
    const server = fakeServer({ push: () => ({ results: [{ mutationId: first!.mutationId, status: 'applied' }] }) });
    // El servidor nunca confirma la segunda: el ciclo se corta sin girar sin fin.
    await run(server);
    expect((await listOutbox(db)).map((m) => m.entity)).toEqual(['userSettings']);
    expect(server.pushes.length).toBe(2);
  });

  it('NUNCA envía un delete de exercisePref ni de userSettings: queda rechazado en local', async () => {
    await db.outbox.bulkAdd([
      { mutationId: uid(1), entity: 'exercisePref', op: 'delete', id: EX.id, clientUpdatedAt: NOW.toISOString() },
      { mutationId: uid(2), entity: 'userSettings', op: 'delete', id: USER, clientUpdatedAt: NOW.toISOString() },
    ]);
    const server = fakeServer();
    await run(server);
    expect(server.pushes).toEqual([]);
    expect(await listOutbox(db)).toEqual([]);
    expect((await db.rejected.toArray()).map((r) => [r.entity, r.code])).toEqual([
      ['exercisePref', 'VALIDATION_FAILED'],
      ['userSettings', 'VALIDATION_FAILED'],
    ]);
  });

  it('divide el outbox en lotes de a lo más 500 mutaciones', async () => {
    const rows = Array.from({ length: MAX_PUSH_MUTATIONS + 20 }, (_, i) => ({
      mutationId: uid(100 + i),
      entity: 'workoutSet' as const,
      op: 'delete' as const,
      id: uid(5000 + i),
      clientUpdatedAt: NOW.toISOString(),
    }));
    await db.outbox.bulkAdd(rows);
    const server = fakeServer();
    await run(server);
    expect(server.pushes.map((p) => p.mutations.length)).toEqual([MAX_PUSH_MUTATIONS, 20]);
    expect(await db.outbox.count()).toBe(0);
  });

  it('un lote no supera el presupuesto de bytes del servidor (1 MB)', async () => {
    const big = 'x'.repeat(3500);
    await db.outbox.bulkAdd(
      Array.from({ length: 400 }, (_, i) => ({
        mutationId: uid(100 + i),
        entity: 'routine' as const,
        op: 'upsert' as const,
        id: uid(5000 + i),
        clientUpdatedAt: NOW.toISOString(),
        data: { id: uid(5000 + i), name: big },
      })),
    );
    const server = fakeServer();
    await run(server);
    expect(server.pushes.length).toBeGreaterThan(1);
    for (const push of server.pushes) expect(JSON.stringify(push).length).toBeLessThan(1_000_000);
    expect(await db.outbox.count()).toBe(0);
  });

  it('un fallo de red deja el outbox intacto y no hace pull', async () => {
    await savePref(db, deps, EX, { favorite: true });
    const server = fakeServer({ push: () => Promise.reject(new ApiError('NETWORK', 0)) });
    await expect(run(server)).rejects.toMatchObject({ code: 'NETWORK' });
    expect(await db.outbox.count()).toBe(1);
    expect(server.pulls).toEqual([]);
  });
});

describe('pull', () => {
  const change = (seq: number, entity: 'routine' | 'userSettings' | 'exercisePref' | 'workout', id: string, data: unknown, deleted = false): PullResponse['changes'][number] =>
    ({ entity, id, seq, deleted, ...(deleted ? {} : { data }) }) as PullResponse['changes'][number];
  const routine = (id: string, name: string) => ({ id, name, notes: null, position: 0, items: [] });

  it('aplica altas y lápidas, y guarda el cursor del servidor', async () => {
    await db.routines.put({ id: uid(2), name: 'vieja', notes: null, position: 1, items: [] });
    const server = fakeServer({
      pull: () => ({
        changes: [
          change(5, 'routine', uid(1), routine(uid(1), 'Pecho')),
          change(6, 'routine', uid(2), undefined, true),
          change(7, 'userSettings', USER, { weightUnit: 'lb', theme: 'light', equipment: [], myGymEnabled: true }),
          change(8, 'exercisePref', EX.id, { exerciseId: EX.id, exerciseSource: 'catalog', favorite: true, note: null, aliases: [] }),
        ],
        cursor: 8,
        hasMore: false,
        catalogVersion: 0,
      }),
    });
    await run(server);
    expect((await db.routines.toArray()).map((r) => r.name)).toEqual(['Pecho']);
    expect(await db.userSettings.get(USER)).toEqual({ userId: USER, weightUnit: 'lb', theme: 'light', equipment: [], myGymEnabled: true });
    expect((await db.exercisePrefs.get(EX.id))?.favorite).toBe(true);
    expect((await readSyncState(db)).cursor).toBe(8);
  });

  it('adopta SIEMPRE el cursor devuelto, aunque sea menor (cursor mayor que la secuencia vuelve a 0)', async () => {
    await db.syncState.put({ key: 'cursor', value: 500 });
    const server = fakeServer({ pull: () => ({ changes: [change(3, 'routine', uid(1), routine(uid(1), 'A'))], cursor: 3, hasMore: false, catalogVersion: 0 }) });
    await run(server);
    expect(server.pulls[0]!.cursor).toBe(500);
    expect((await readSyncState(db)).cursor).toBe(3);
  });

  it('pagina mientras hasMore y avanza con cada cursor', async () => {
    const server = fakeServer({
      pull: ({ cursor }) =>
        cursor === 0
          ? { changes: [change(1, 'routine', uid(1), routine(uid(1), 'A'))], cursor: 1, hasMore: true, catalogVersion: 0 }
          : { changes: [change(2, 'routine', uid(2), routine(uid(2), 'B'))], cursor: 2, hasMore: false, catalogVersion: 0 },
    });
    const result = await run(server);
    expect(server.pulls.map((p) => p.cursor)).toEqual([0, 1]);
    expect(result.pulled).toBe(2);
    expect(await db.routines.count()).toBe(2);
  });

  it('si el servidor dice hasMore pero no avanza el cursor, corta (sin bucle infinito)', async () => {
    const server = fakeServer({ pull: ({ cursor }) => ({ changes: [], cursor, hasMore: true, catalogVersion: 0 }) });
    await run(server);
    expect(server.pulls.length).toBe(1);
  });

  it('envía el pendiente restante, con el tope de 100 000', async () => {
    await savePref(db, deps, EX, { favorite: true });
    const server = fakeServer({ push: () => ({ results: [] }) });
    await run(server);
    expect(server.pulls[0]!.pending).toBe(1);
  });

  it('recorta el pendiente al tope del servidor', () => {
    expect(pendingForServer(MAX_PENDING_COUNT + 5)).toBe(MAX_PENDING_COUNT);
    expect(pendingForServer(0)).toBe(0);
  });

  it('no pisa un cambio local pendiente para el mismo id, pero una lápida sí gana', async () => {
    await db.routines.put({ id: uid(1), name: 'local', notes: null, position: 0, items: [] });
    await db.routines.put({ id: uid(2), name: 'local2', notes: null, position: 1, items: [] });
    await db.outbox.bulkAdd([
      { mutationId: uid(10), entity: 'routine', op: 'upsert', id: uid(1), clientUpdatedAt: NOW.toISOString(), data: routine(uid(1), 'local') },
      { mutationId: uid(11), entity: 'routine', op: 'upsert', id: uid(2), clientUpdatedAt: NOW.toISOString(), data: routine(uid(2), 'local2') },
    ]);
    const server = fakeServer({
      push: () => ({ results: [] }),
      pull: () => ({
        changes: [change(1, 'routine', uid(1), routine(uid(1), 'del servidor')), change(2, 'routine', uid(2), undefined, true)],
        cursor: 2,
        hasMore: false,
        catalogVersion: 0,
      }),
    });
    await run(server);
    expect((await db.routines.get(uid(1)))?.name).toBe('local');
    expect(await db.routines.get(uid(2))).toBeUndefined();
  });

  it('una lápida de userSettings o exercisePref no borra nada en local', async () => {
    await db.userSettings.put({ userId: USER, weightUnit: 'lb', theme: 'dark', equipment: [], myGymEnabled: false });
    const server = fakeServer({ pull: () => ({ changes: [change(1, 'userSettings', USER, undefined, true)], cursor: 1, hasMore: false, catalogVersion: 0 }) });
    await run(server);
    expect((await db.userSettings.get(USER))?.weightUnit).toBe('lb');
  });

  it('una lápida de sesión borra también sus hijos locales', async () => {
    await db.workouts.put({ id: uid(1), routineId: null, routineName: null, startedAt: NOW.toISOString(), endedAt: null, status: 'active', notes: null });
    await db.workoutExercises.put({ id: uid(2), workoutId: uid(1), position: 0, exerciseId: EX.id, exerciseSource: 'catalog', exerciseName: 'Press', trackingType: 'weight_reps', restS: null, target: null });
    await db.workoutSets.put({ id: uid(3), workoutExerciseId: uid(2), position: 0, isWarmup: false, weight: null, reps: 5, durationS: null, distanceM: null, doneAt: null });
    const server = fakeServer({ pull: () => ({ changes: [change(1, 'workout', uid(1), undefined, true)], cursor: 1, hasMore: false, catalogVersion: 0 }) });
    await run(server);
    expect(await db.workouts.count()).toBe(0);
    expect(await db.workoutExercises.count()).toBe(0);
    expect(await db.workoutSets.count()).toBe(0);
  });

  it('avisa la versión de catálogo del servidor y deja la hora del último ciclo bueno', async () => {
    const seen: number[] = [];
    const server = fakeServer({ pull: ({ cursor }) => ({ changes: [], cursor, hasMore: false, catalogVersion: 4 }) });
    await runSyncCycle({ api: server.api, db, now: () => NOW, onCatalogVersion: (v) => void seen.push(v) });
    expect(seen).toEqual([4]);
    expect((await readSyncState(db)).lastSuccessAt).toBe(NOW.toISOString());
  });

  it('con varias páginas avisa la versión de catálogo una sola vez por ciclo (B6)', async () => {
    const seen: number[] = [];
    const server = fakeServer({ pull: ({ cursor }) => ({ changes: [], cursor: cursor + 1, hasMore: cursor < 2, catalogVersion: 4 }) });
    await runSyncCycle({ api: server.api, db, now: () => NOW, onCatalogVersion: (v) => void seen.push(v) });
    expect(server.pulls).toHaveLength(3);
    expect(seen).toEqual([4]);
  });

  it('un fallo a mitad no mueve el cursor ni marca éxito', async () => {
    await db.syncState.clear(); // dispositivo sin ningún ciclo previo
    const server = fakeServer({ pull: () => Promise.reject(new ApiError('INTERNAL', 500)) });
    await expect(run(server)).rejects.toMatchObject({ code: 'INTERNAL' });
    expect(await readSyncState(db)).toEqual({ cursor: 0, lastSuccessAt: null });
  });
});

describe('rechazos', () => {
  it('guarda los datos de la mutación rechazada para poder exportarlos (B3)', async () => {
    await savePref(db, deps, EX, { note: 'nota que el servidor rechaza' });
    const server = fakeServer({
      push: (req) => ({ results: req.mutations.map((m) => ({ mutationId: m.mutationId, status: 'rejected' as const, code: 'VALIDATION_FAILED' })) }),
    });
    await run(server);
    const [row] = await db.rejected.toArray();
    expect(row?.data).toMatchObject({ exerciseId: EX.id, note: 'nota que el servidor rechaza' });
  });

  it('un delete rechazado no tiene datos', async () => {
    await db.outbox.add({ mutationId: uid(1), entity: 'routine', op: 'delete', id: uid(2), clientUpdatedAt: NOW.toISOString() });
    const server = fakeServer({ push: (req) => ({ results: req.mutations.map((m) => ({ mutationId: m.mutationId, status: 'rejected' as const, code: 'NOT_FOUND' })) }) });
    await run(server);
    expect((await db.rejected.toArray())[0]).not.toHaveProperty('data');
  });
});

describe('convergencia cuando el servidor responde «stale» (CA-30, CA-72)', () => {
  it('el dispositivo termina con la versión del servidor, no con la suya descartada', async () => {
    const server = fakeServer({
      push: (req) => ({ results: req.mutations.map((m) => ({ mutationId: m.mutationId, status: 'stale' as const })) }),
      pull: ({ cursor }) => ({
        changes: cursor < 5 ? [{ entity: 'exercisePref', id: EX.id, seq: 5, deleted: false, data: { exerciseId: EX.id, exerciseSource: 'catalog', favorite: false, note: 'del servidor', aliases: [] } }] : [],
        cursor: 5,
        hasMore: false,
        catalogVersion: 0,
      }),
    });
    await run(server);
    expect((await db.exercisePrefs.get(EX.id))?.note).toBe('del servidor');
    await savePref(db, deps, EX, { note: 'edición con reloj atrasado' });
    await run(server);
    await run(server);
    expect(await listOutbox(db)).toEqual([]);
    expect((await db.exercisePrefs.get(EX.id))?.note).toBe('del servidor');
  });

  it('también tras «duplicate» (la respuesta «stale» se perdió y se reintentó): vuelve a bajar desde 0', async () => {
    await db.syncState.put({ key: 'cursor', value: 5 });
    await savePref(db, deps, EX, { note: 'local' });
    const server = fakeServer({ push: (req) => ({ results: req.mutations.map((m) => ({ mutationId: m.mutationId, status: 'duplicate' as const })) }) });
    await run(server);
    expect(server.pulls[0]!.cursor).toBe(0);
  });

  it('un «stale» o «duplicate» de un delete no reinicia el cursor (descartar una sesión no baja todo de nuevo)', async () => {
    await db.syncState.put({ key: 'cursor', value: 5 });
    await db.outbox.add({ mutationId: uid(1), entity: 'workoutSet', op: 'delete', id: uid(2), clientUpdatedAt: NOW.toISOString() });
    await db.outbox.add({ mutationId: uid(3), entity: 'workoutSet', op: 'delete', id: uid(4), clientUpdatedAt: NOW.toISOString() });
    const server = fakeServer({
      push: (req) => ({ results: req.mutations.map((m, i) => ({ mutationId: m.mutationId, status: i === 0 ? ('stale' as const) : ('duplicate' as const) })) }),
    });
    await run(server);
    expect(server.pulls[0]!.cursor).toBe(5);
    expect(await listOutbox(db)).toEqual([]);
  });

  it('con todo aplicado no se vuelve a bajar nada: se conserva el cursor', async () => {
    await db.syncState.put({ key: 'cursor', value: 5 });
    await savePref(db, deps, EX, { note: 'local' });
    const server = fakeServer();
    await run(server);
    expect(server.pulls[0]!.cursor).toBe(5);
  });
});

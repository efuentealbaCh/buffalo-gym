import { pullResponseSchema } from '@app/shared';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Client, DEVICE, freshDb, ownerClient, startApp, startPostgres, stopPostgres, type PgHarness, type TestApp } from './auth.helpers.ts';
import {
  customExerciseData,
  pull,
  pullAll,
  pushOk,
  remove,
  seedCatalog,
  upsert,
  uuid,
  workoutData,
  workoutExerciseData,
  workoutSetData,
  type SeededCatalog,
} from './sync.helpers.ts';

let pg: PgHarness;
let app: TestApp;
let owner: Client;
let catalog: SeededCatalog;

const NOW = new Date('2026-12-07T00:00:00.000Z');
const DAY = 86_400_000;

beforeAll(async () => {
  pg = await startPostgres();
}, 120_000);
afterAll(() => stopPostgres(pg));
beforeEach(async () => {
  app = await startApp(await freshDb(pg), { rateLimit: { userPerMin: 100_000, ipPerMin: 100_000, authIpPerMin: 100_000 } });
  app.clock.now = NOW;
  owner = await ownerClient(app);
  catalog = await seedCatalog(app.sql);
});
afterEach(() => app.close());

/** Otro dispositivo de la misma persona, con su propia sesion y su propio cursor. */
async function otherDevice(): Promise<Client> {
  const client = new Client(app);
  expect((await client.login('dueno', undefined, { ...DEVICE, os: 'ios', formFactor: 'phone' })).status).toBe(200);
  return client;
}

async function createCustoms(client: Client, n: number): Promise<string[]> {
  const mutations = Array.from({ length: n }, () => {
    const id = uuid();
    return upsert('customExercise', id, customExerciseData(id));
  });
  await pushOk(client, mutations);
  return mutations.map((m) => m.id);
}

describe('GET /sync/pull: cursor y paginacion', () => {
  it('sin cambios devuelve el mismo cursor y hasMore=false', async () => {
    const res = await pull(owner, 'cursor=0');
    pullResponseSchema.parse(res);
    expect(res).toMatchObject({ changes: [], cursor: 0, hasMore: false, catalogVersion: catalog.version });
    expect(await pull(owner, 'cursor=0')).toMatchObject({ cursor: 0 });
  });

  it('pagina con limit: cada pagina avanza el cursor, no repite y la ultima dice hasMore=false', async () => {
    const created = await createCustoms(owner, 5);
    const first = await pull(owner, 'cursor=0&limit=2');
    expect(first.changes).toHaveLength(2);
    expect(first.hasMore).toBe(true);
    expect(first.cursor).toBe(first.changes[1]?.seq);
    const second = await pull(owner, `cursor=${first.cursor}&limit=2`);
    expect(second.hasMore).toBe(true);
    const third = await pull(owner, `cursor=${second.cursor}&limit=2`);
    expect(third.hasMore).toBe(false);
    expect(third.changes).toHaveLength(1);
    const ids = [...first.changes, ...second.changes, ...third.changes].map((c) => c.id);
    expect(ids.sort()).toEqual([...created].sort());
    expect((await pull(owner, `cursor=${third.cursor}`)).changes).toEqual([]);
  });

  it('el orden es numerico: con mas de 10 cambios la pagina trae 9, 10, 11 y no 1, 10, 11', async () => {
    await createCustoms(owner, 12);
    const seqs: number[] = [];
    let cursor = 0;
    for (;;) {
      const page = await pull(owner, `cursor=${cursor}&limit=5`);
      seqs.push(...page.changes.map((c) => c.seq));
      cursor = page.cursor;
      if (!page.hasMore) break;
    }
    expect(seqs).toHaveLength(12);
    expect(seqs).toEqual([...seqs].sort((a, b) => a - b));
    expect(new Set(seqs).size).toBe(12);
  });

  it('una pagina exacta (n = limit) no promete mas', async () => {
    await createCustoms(owner, 3);
    const page = await pull(owner, 'cursor=0&limit=3');
    expect(page).toMatchObject({ hasMore: false });
    expect(page.changes).toHaveLength(3);
  });

  it('la misma fila editada dos veces aparece una vez, con su seq mas reciente', async () => {
    const c = uuid();
    await pushOk(owner, [upsert('customExercise', c, customExerciseData(c, { name: 'v1' }), '2026-12-06T10:00:00.000Z')]);
    const firstSeq = (await pull(owner)).changes[0]?.seq as number;
    await pushOk(owner, [upsert('customExercise', c, customExerciseData(c, { name: 'v2' }), '2026-12-06T10:01:00.000Z')]);
    const afterEdit = await pull(owner, `cursor=${firstSeq}`);
    expect(afterEdit.changes).toHaveLength(1);
    expect(afterEdit.changes[0]?.data.name).toBe('v2');
    expect(afterEdit.changes[0]?.seq).toBeGreaterThan(firstSeq);
  });

  it('valida la consulta: limit fuera de 1..1000, cursor negativo o no numerico, pending fuera de 0..100000', async () => {
    for (const q of ['limit=0', 'limit=1001', 'cursor=-1', 'cursor=abc', 'pending=-1', 'pending=100001', 'pending=2147483648', 'pending=99999999999999']) {
      const res = await owner.get(`/sync/pull?${q}`);
      expect(res.status, q).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_FAILED');
    }
    expect((await owner.get('/sync/pull?limit=1000')).status).toBe(200);
    expect((await owner.get('/sync/pull?pending=100000')).status).toBe(200);
  });

  it('un cursor mayor que la secuencia del servidor (por ejemplo tras restaurar un respaldo) devuelve todo y lo corrige', async () => {
    await createCustoms(owner, 3);
    const res = await pull(owner, 'cursor=999999999');
    expect(res.changes).toHaveLength(3);
    expect(res.cursor).toBeLessThan(999_999_999);
  });
});

describe('varios dispositivos de la misma persona (CA-30, CA-72)', () => {
  it('dos dispositivos que escriben a la vez: no se pierde ninguna serie y cada uno recibe las del otro', async () => {
    const phone = owner;
    const tablet = await otherDevice();
    const [w, we] = [uuid(), uuid()];
    await pushOk(phone, [upsert('workout', w, workoutData(w)), upsert('workoutExercise', we, workoutExerciseData(we, w, catalog.bench))]);
    const phoneSets = [uuid(), uuid()];
    const tabletSets = [uuid(), uuid()];
    await Promise.all([
      pushOk(phone, phoneSets.map((id, i) => upsert('workoutSet', id, workoutSetData(id, we, { position: i })))),
      pushOk(tablet, tabletSets.map((id, i) => upsert('workoutSet', id, workoutSetData(id, we, { position: i + 2 })))),
    ]);
    const live = (await app.sql<{ id: string }[]>`SELECT id FROM workout_sets WHERE deleted_at IS NULL`).map((r) => r.id);
    expect(live.sort()).toEqual([...phoneSets, ...tabletSets].sort());
    const tabletView = (await pullAll(tablet)).filter((c) => c.entity === 'workoutSet').map((c) => c.id);
    const phoneView = (await pullAll(phone)).filter((c) => c.entity === 'workoutSet').map((c) => c.id);
    expect(tabletView.sort()).toEqual(live.sort());
    expect(phoneView.sort()).toEqual(live.sort());
  });

  it('un dispositivo que vuelve tras 14 dias recibe todo, incluidas lapidas, sin duplicar, y puede enviar lo suyo', async () => {
    const phone = owner;
    const tablet = await otherDevice();
    const [first] = await createCustoms(phone, 2);
    const synced = await pull(tablet);
    expect(synced.changes).toHaveLength(2);
    // 14 dias despues, el telefono siguio trabajando mientras la tablet estaba apagada.
    app.clock.now = new Date(NOW.getTime() + 14 * DAY);
    const more = await createCustoms(phone, 3);
    await pushOk(phone, [remove('customExercise', first as string, new Date(NOW.getTime() + 14 * DAY - 1000).toISOString())]);
    const back = await pull(tablet, `cursor=${synced.cursor}&limit=1000`);
    expect(back.changes.map((c) => c.id).sort()).toEqual([first, ...more].sort());
    expect(back.changes.find((c) => c.id === first)?.deleted).toBe(true);
    // Y un dispositivo con el cursor en 0 (reinstalado) recibe el estado completo exacto.
    const fresh = await pullAll(await otherDevice());
    expect(fresh).toHaveLength(5); // los 2 primeros (uno ya con lapida) y los 3 nuevos
    // La tablet envia lo suyo y el telefono lo recibe.
    const [mine] = await createCustoms(tablet, 1);
    expect((await pullAll(phone)).some((c) => c.id === mine)).toBe(true);
  });

  it('cada dispositivo muestra su propio estado de sincronizacion', async () => {
    const tablet = await otherDevice();
    await pull(owner, 'pending=2');
    app.clock.now = new Date(NOW.getTime() + 5_000);
    await pull(tablet, 'pending=0');
    const devices = (await owner.get('/devices')).body as { current: boolean; pendingCount: number; lastPullAt: string }[];
    expect(devices.find((d) => d.current)).toMatchObject({ pendingCount: 2, lastPullAt: NOW.toISOString() });
    expect(devices.find((d) => !d.current)).toMatchObject({ pendingCount: 0, lastPullAt: new Date(NOW.getTime() + 5_000).toISOString() });
  });
});

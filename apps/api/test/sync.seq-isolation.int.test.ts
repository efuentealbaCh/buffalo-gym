/**
 * El cursor de sincronizacion es por usuario (ADR 0013, hallazgo S-04): lo que escribe otra persona no deja
 * ninguna huella en los `seq`, el `cursor` ni el reinicio del cursor de quien lee.
 * Los `seq` no son densos (un upsert que actualiza consume 2, uno `stale` consume 1): nada aqui exige consecutivos.
 */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Client, DEVICE, freshDb, memberClient, ownerClient, startApp, startPostgres, stopPostgres, type PgHarness, type TestApp } from './auth.helpers.ts';
import {
  customExerciseData,
  pull,
  pullAll,
  push,
  pushOk,
  remove,
  upsert,
  uuid,
  workoutData,
  workoutExerciseData,
  workoutSetData,
} from './sync.helpers.ts';

let pg: PgHarness;
const apps: TestApp[] = [];

const NOW = new Date('2026-12-07T00:00:00.000Z');
const T1 = '2026-12-06T10:00:00.000Z';
const T2 = '2026-12-06T10:05:00.000Z';
const OLD = '2026-12-06T09:00:00.000Z';
const RATE = { rateLimit: { userPerMin: 100_000, ipPerMin: 100_000, authIpPerMin: 100_000 } };

beforeAll(async () => {
  pg = await startPostgres();
}, 120_000);
afterAll(() => stopPostgres(pg));
afterEach(async () => {
  await Promise.all(apps.splice(0).map((app) => app.close()));
});

interface World {
  app: TestApp;
  a: Client;
  b: Client;
  aId: string;
  bId: string;
}

async function world(): Promise<World> {
  const app = await startApp(await freshDb(pg), RATE);
  apps.push(app);
  app.clock.now = NOW;
  const a = await ownerClient(app);
  const b = await memberClient(app, a);
  const aId = (await a.get('/me')).body.user.id;
  const bId = (await b.get('/me')).body.user.id;
  return { app, a, b, aId, bId };
}

/** Ejercicio de sesion que apunta a un ejercicio propio (sin depender de un catalogo con ids al azar). */
const weData = (we: string, wo: string, customId: string) => workoutExerciseData(we, wo, customId, { exerciseSource: 'custom' });

/** Ids deterministas: el mismo guion corre sobre dos bases y debe producir respuestas identicas. */
const det = (prefix: string, n: number): string => `${prefix}0000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const aid = (n: number) => det('a', n);
const bid = (n: number) => det('b', n);

const lastSeq = async (app: TestApp, userId: string): Promise<number> => {
  const [row] = await app.sql<{ last_seq: string }[]>`SELECT last_seq::text FROM user_sync_state WHERE user_id = ${userId}`;
  return row ? Number(row.last_seq) : 0;
};

/** Todos los `seq` del usuario en las 7 tablas. */
const allSeqs = async (app: TestApp, userId: string): Promise<number[]> => {
  const rows = await app.sql<{ seq: string }[]>`
    SELECT seq::text FROM (
      SELECT seq, user_id FROM custom_exercises UNION ALL SELECT seq, user_id FROM exercise_prefs
      UNION ALL SELECT seq, user_id FROM user_settings UNION ALL SELECT seq, user_id FROM routines
      UNION ALL SELECT seq, user_id FROM workouts UNION ALL SELECT seq, user_id FROM workout_exercises
      UNION ALL SELECT seq, user_id FROM workout_sets) t
    WHERE user_id = ${userId}`;
  return rows.map((r) => Number(r.seq));
};

/** Actividad de B entre los pasos de A: altas, ediciones, lapida en cascada, rechazos y pulls. */
async function noiseFromB(w: World, round: number): Promise<void> {
  const base = round * 10;
  const [c, wo, we, ws] = [bid(base + 1), bid(base + 2), bid(base + 3), bid(base + 4)];
  await pushOk(w.b, [
    upsert('customExercise', c, customExerciseData(c), T1),
    upsert('workout', wo, workoutData(wo), T1),
    upsert('workoutExercise', we, weData(we, wo, c), T1),
    upsert('workoutSet', ws, workoutSetData(ws, we), T1),
  ]);
  await pushOk(w.b, [upsert('customExercise', c, customExerciseData(c, { name: 'editado' }), T2)]);
  await pushOk(w.b, [upsert('customExercise', c, customExerciseData(c, { name: 'viejo' }), OLD)]); // stale
  await pushOk(w.b, [remove('customExercise', bid(base + 9), T2)]); // rechazada
  await pushOk(w.b, [remove('workout', wo, T2)]); // lapida con cascada
  await pull(w.b, 'cursor=0');
}

/** El guion de A; devuelve todo lo que A observa. */
async function scriptOfA(w: World, noise: boolean): Promise<unknown[]> {
  const seen: unknown[] = [];
  const step = async (round: number) => {
    if (noise) await noiseFromB(w, round);
  };
  const [c1, c2, c3] = [aid(1), aid(2), aid(3)];
  await step(1);
  await pushOk(w.a, [upsert('customExercise', c1, customExerciseData(c1), T1), upsert('customExercise', c2, customExerciseData(c2), T1)]);
  await step(2);
  seen.push(await pull(w.a, 'cursor=0'));
  const [wo, we, ws] = [aid(10), aid(11), aid(12)];
  await pushOk(w.a, [
    upsert('workout', wo, workoutData(wo), T1),
    upsert('workoutExercise', we, weData(we, wo, c1), T1),
    upsert('workoutSet', ws, workoutSetData(ws, we), T1),
  ]);
  await step(3);
  seen.push(await pull(w.a, 'cursor=0&limit=2'));
  await pushOk(w.a, [upsert('customExercise', c1, customExerciseData(c1, { name: 'editado' }), T2)]);
  await step(4);
  await pushOk(w.a, [upsert('customExercise', c2, customExerciseData(c2, { name: 'viejo' }), OLD)]); // stale
  await pushOk(w.a, [remove('customExercise', aid(99), T2), upsert('customExercise', c3, customExerciseData(c3), T1)]); // rechazada + alta
  await step(5);
  await pushOk(w.a, [remove('workout', wo, T2)]); // lapida en cascada
  await step(6);
  for (const query of ['cursor=0', 'cursor=0&limit=3', 'cursor=2&limit=2', 'cursor=999999999', 'cursor=999999999&limit=1']) {
    seen.push(await pull(w.a, query));
  }
  seen.push(await pullAll(w.a));
  return seen;
}

describe('S-04: la actividad de otras personas no deja huella en el cursor de A', () => {
  it('el mismo guion de A da respuestas identicas con y sin B escribiendo entre cada paso', async () => {
    const quiet = await world();
    const noisy = await world();
    const withoutB = await scriptOfA(quiet, false);
    const withB = await scriptOfA(noisy, true);
    expect(withB).toEqual(withoutB);
    // B si escribio: la prueba no es vacia.
    expect(await lastSeq(noisy.app, noisy.bId)).toBeGreaterThan(20);
    expect(await lastSeq(quiet.app, quiet.bId)).toBe(0);
    expect(await lastSeq(noisy.app, noisy.aId)).toBe(await lastSeq(quiet.app, quiet.aId));
  });
});

describe('S-04: el reinicio del cursor ya no es un oraculo', () => {
  it('cursor = last_seq no reinicia; last_seq + 1 si, escriba B 0 o 1000 cambios', async () => {
    const w = await world();
    const [c1, c2] = [aid(1), aid(2)];
    await pushOk(w.a, [upsert('customExercise', c1, customExerciseData(c1), T1), upsert('customExercise', c2, customExerciseData(c2), T1)]);
    const mine = await lastSeq(w.app, w.aId);
    const probe = async () => ({
      atLast: await pull(w.a, `cursor=${mine}`),
      above: await pull(w.a, `cursor=${mine + 1}`),
    });
    const before = await probe();
    expect(before.atLast).toMatchObject({ changes: [], cursor: mine, hasMore: false });
    expect(before.above.changes.map((c) => c.id).sort()).toEqual([c1, c2].sort());

    const bc = bid(1);
    await pushOk(w.b, [upsert('customExercise', bc, customExerciseData(bc), T1)]);
    await w.app.sql.unsafe(`DO $$ BEGIN FOR i IN 1..1000 LOOP UPDATE custom_exercises SET name = 'n' || i WHERE id = '${bc}'; END LOOP; END $$`); // bc es un uuid fijo de la prueba
    expect(await lastSeq(w.app, w.bId)).toBeGreaterThan(1000);

    const after = await probe();
    expect(after).toEqual(before);
  });

  it('un usuario sin cambios con cursor=1 recibe cursor 0', async () => {
    const w = await world();
    expect(await pull(w.b, 'cursor=1')).toMatchObject({ changes: [], cursor: 0, hasMore: false });
    await pushOk(w.a, [upsert('customExercise', aid(1), customExerciseData(aid(1)), T1)]);
    expect(await pull(w.b, 'cursor=1')).toMatchObject({ changes: [], cursor: 0, hasMore: false });
  });
});

describe('S-04: los intentos de A sobre ids de B no tocan a B', () => {
  it('upsert y delete de A sobre filas de B son NOT_FOUND y dejan last_seq(B) igual', async () => {
    const w = await world();
    const [c, wo] = [bid(1), bid(2)];
    await pushOk(w.b, [upsert('customExercise', c, customExerciseData(c), T1), upsert('workout', wo, workoutData(wo), T1)]);
    const bBefore = await lastSeq(w.app, w.bId);
    const bSeqs = await allSeqs(w.app, w.bId);
    const results = await pushOk(w.a, [
      upsert('customExercise', c, customExerciseData(c, { name: 'robado' }), T2),
      remove('customExercise', c, T2),
      upsert('workout', wo, workoutData(wo, { notes: 'robado' }), T2),
      remove('workout', wo, T2),
    ]);
    expect(results.map((r) => [r.status, r.code])).toEqual(Array(4).fill(['rejected', 'NOT_FOUND']));
    expect(await lastSeq(w.app, w.bId)).toBe(bBefore);
    expect(await allSeqs(w.app, w.bId)).toEqual(bSeqs);
    expect((await pullAll(w.b)).every((ch) => !ch.deleted && ch.data?.name !== 'robado' && ch.data?.notes !== 'robado')).toBe(true);
  });
});

describe('S-04: concurrencia', () => {
  it('A y B empujan lotes a la vez: sin errores ni deadlocks, y cada uno pagina su pull completo sin saltos ni repetidos', async () => {
    const w = await world();
    const batches = 6;
    const per = 8;
    const run = async (client: Client, prefix: (n: number) => string): Promise<string[]> => {
      const all: string[] = [];
      for (let i = 0; i < batches; i += 1) {
        const ids = Array.from({ length: per }, (_, j) => prefix(i * per + j + 1));
        await pushOk(client, ids.map((id) => upsert('customExercise', id, customExerciseData(id), T1)));
        all.push(...ids);
      }
      return all;
    };
    const [aIds, bIds] = await Promise.all([run(w.a, aid), run(w.b, bid)]);
    for (const [client, ids] of [[w.a, aIds], [w.b, bIds]] as const) {
      const seen: { id: string; seq: number }[] = [];
      let cursor = 0;
      for (;;) {
        const page = await pull(client, `cursor=${cursor}&limit=5`);
        seen.push(...page.changes.map((c) => ({ id: c.id, seq: c.seq })));
        cursor = page.cursor;
        if (!page.hasMore) break;
      }
      expect(seen.map((s) => s.id).sort()).toEqual([...ids].sort());
      expect(new Set(seen.map((s) => s.seq)).size).toBe(ids.length);
      expect(seen.map((s) => s.seq)).toEqual([...seen.map((s) => s.seq)].sort((x, y) => x - y));
    }
  });

  it('el mismo usuario desde dos dispositivos a la vez: los seq son unicos entre las 7 tablas y un pull con limit pequeno recoge todo', async () => {
    const w = await world();
    const tablet = new Client(w.app);
    expect((await tablet.login('dueno', undefined, { ...DEVICE, os: 'ios', formFactor: 'phone' })).status).toBe(200);
    const [wo, we] = [aid(1), aid(2)];
    await pushOk(w.a, [upsert('customExercise', aid(300), customExerciseData(aid(300)), T1), upsert('workout', wo, workoutData(wo), T1), upsert('workoutExercise', we, weData(we, wo, aid(300)), T1)]);
    const mk = (prefix: number, n: number) => Array.from({ length: n }, (_, i) => aid(prefix + i));
    const sets = mk(100, 6);
    const customs = mk(200, 6);
    await Promise.all([
      pushOk(w.a, sets.map((id, i) => upsert('workoutSet', id, workoutSetData(id, we, { position: i }), T1))),
      pushOk(tablet, customs.map((id) => upsert('customExercise', id, customExerciseData(id), T1))),
      pushOk(w.a, [upsert('workout', wo, workoutData(wo, { notes: 'a' }), T2)]),
      pushOk(tablet, [upsert('workout', wo, workoutData(wo, { notes: 'b' }), T2)]),
    ]);
    const seqs = await allSeqs(w.app, w.aId);
    expect(new Set(seqs).size).toBe(seqs.length);
    expect(Math.max(...seqs)).toBeLessThanOrEqual(await lastSeq(w.app, w.aId));
    const seen: string[] = [];
    let cursor = 0;
    for (;;) {
      const page = await pull(w.a, `cursor=${cursor}&limit=2`);
      seen.push(...page.changes.map((c) => c.id));
      cursor = page.cursor;
      if (!page.hasMore) break;
    }
    expect(seen.sort()).toEqual([aid(300), wo, we, ...sets, ...customs].sort());
  });
});

describe('S-04: contador y savepoints', () => {
  it('una mutacion rechazada en medio no consume contador, y un duplicate tampoco', async () => {
    const w = await world();
    const [c1, c2] = [aid(1), aid(2)];
    const ok1 = upsert('customExercise', c1, customExerciseData(c1), T1);
    const bad = remove('customExercise', aid(99), T2);
    const ok2 = upsert('customExercise', c2, customExerciseData(c2), T1);
    const res = await push(w.a, [ok1, bad, ok2]);
    expect(res.body.results.map((r: { status: string }) => r.status)).toEqual(['applied', 'rejected', 'applied']);
    // Dos altas = dos incrementos (uno por fila nueva): la rechazada no deja hueco.
    expect(await allSeqs(w.app, w.aId).then((s) => s.sort((x, y) => x - y))).toEqual([1, 2]);
    expect(await lastSeq(w.app, w.aId)).toBe(2);

    const again = await pushOk(w.a, [ok1, bad, ok2]);
    expect(again.map((r) => r.status)).toEqual(['duplicate', 'rejected', 'duplicate']); // la rechazada no se recuerda: se rechaza otra vez, sin escribir
    expect(await lastSeq(w.app, w.aId)).toBe(2);
    expect(await lastSeq(w.app, w.bId)).toBe(0);
  });
});

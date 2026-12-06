/**
 * Matriz de acceso cruzado de las 7 entidades (I-3, I-8, NF-08): B nunca lee, pisa ni borra lo de A,
 * y un recurso ajeno responde igual que uno inexistente (CA-06).
 */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Client, freshDb, memberClient, ownerClient, startApp, startPostgres, stopPostgres, type PgHarness, type TestApp } from './auth.helpers.ts';
import {
  customExerciseData,
  pull,
  pullAll,
  pushOk,
  remove,
  routineData,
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
let a: Client;
let b: Client;
let aId: string;
let bId: string;
let catalog: SeededCatalog;
const ids = { custom: '', routine: '', workout: '', workoutExercise: '', workoutSet: '' };

const NOW = new Date('2026-12-07T00:00:00.000Z');
const LATER = new Date(NOW.getTime() - 1000).toISOString(); // mas nuevo que lo que A dejo, pero no futuro

beforeAll(async () => {
  pg = await startPostgres();
}, 120_000);
afterAll(() => stopPostgres(pg));
afterEach(() => app.close());

beforeEach(async () => {
  app = await startApp(await freshDb(pg), { rateLimit: { userPerMin: 100_000, ipPerMin: 100_000, authIpPerMin: 100_000 } });
  app.clock.now = NOW;
  a = await ownerClient(app);
  b = await memberClient(app, a);
  aId = (await a.get('/me')).body.user.id;
  bId = (await b.get('/me')).body.user.id;
  catalog = await seedCatalog(app.sql);
  Object.assign(ids, { custom: uuid(), routine: uuid(), workout: uuid(), workoutExercise: uuid(), workoutSet: uuid() });
  const aTime = '2026-12-06T10:00:00.000Z';
  await pushOk(a, [
    upsert('customExercise', ids.custom, customExerciseData(ids.custom, { name: 'Solo de A' }), aTime),
    upsert('exercisePref', catalog.bench, { exerciseId: catalog.bench, exerciseSource: 'catalog', favorite: true, note: 'nota de A', aliases: ['a'] }, aTime),
    upsert('userSettings', aId, { weightUnit: 'lb', theme: 'light', equipment: ['barbell'], myGymEnabled: true }, aTime),
    upsert('routine', ids.routine, routineData(ids.routine, [], { name: 'Rutina de A' }), aTime),
    upsert('workout', ids.workout, workoutData(ids.workout, { notes: 'sesion de A' }), aTime),
    upsert('workoutExercise', ids.workoutExercise, workoutExerciseData(ids.workoutExercise, ids.workout, catalog.bench), aTime),
    upsert('workoutSet', ids.workoutSet, workoutSetData(ids.workoutSet, ids.workoutExercise), aTime),
  ]);
});

const TABLES = ['custom_exercises', 'exercise_prefs', 'user_settings', 'routines', 'workouts', 'workout_exercises', 'workout_sets'] as const;

/** Todo lo de A en las 7 tablas, con seq y sellos incluidos: cualquier escritura ajena lo cambiaria. */
async function snapshotOfA(): Promise<string> {
  const parts: unknown[] = [];
  for (const table of TABLES) {
    parts.push(await app.sql.unsafe(`SELECT to_jsonb(t) AS row FROM ${table} t WHERE user_id = '${aId}' ORDER BY seq`));
  }
  return JSON.stringify(parts);
}

const codeOf = async (client: Client, m: ReturnType<typeof upsert>) => (await pushOk(client, [m]))[0]?.code;

describe('I-3: B no puede pisar ni borrar filas de A', () => {
  it('customExercise: upsert y delete con el id de A son NOT_FOUND', async () => {
    const before = await snapshotOfA();
    expect(await codeOf(b, upsert('customExercise', ids.custom, customExerciseData(ids.custom, { name: 'Robado' }), LATER))).toBe('NOT_FOUND');
    expect(await codeOf(b, remove('customExercise', ids.custom, LATER))).toBe('NOT_FOUND');
    expect(await snapshotOfA()).toBe(before);
  });

  it('routine: upsert y delete con el id de A son NOT_FOUND', async () => {
    const before = await snapshotOfA();
    expect(await codeOf(b, upsert('routine', ids.routine, routineData(ids.routine, [], { name: 'Robada' }), LATER))).toBe('NOT_FOUND');
    expect(await codeOf(b, remove('routine', ids.routine, LATER))).toBe('NOT_FOUND');
    expect(await snapshotOfA()).toBe(before);
  });

  it('workout: upsert y delete con el id de A son NOT_FOUND y la cascada de A queda intacta', async () => {
    const before = await snapshotOfA();
    expect(await codeOf(b, upsert('workout', ids.workout, workoutData(ids.workout, { notes: 'robada' }), LATER))).toBe('NOT_FOUND');
    expect(await codeOf(b, remove('workout', ids.workout, LATER))).toBe('NOT_FOUND');
    expect(await snapshotOfA()).toBe(before);
    expect(await app.sql`SELECT 1 FROM workout_sets WHERE id = ${ids.workoutSet} AND deleted_at IS NULL`).toHaveLength(1);
  });

  it('workoutExercise: con el id de A es NOT_FOUND; colgar uno nuevo de la sesion de A es PARENT_NOT_FOUND', async () => {
    const before = await snapshotOfA();
    const bWorkout = uuid();
    await pushOk(b, [upsert('workout', bWorkout, workoutData(bWorkout))]);
    expect(await codeOf(b, upsert('workoutExercise', ids.workoutExercise, workoutExerciseData(ids.workoutExercise, bWorkout, catalog.bench), LATER))).toBe('NOT_FOUND');
    expect(await codeOf(b, remove('workoutExercise', ids.workoutExercise, LATER))).toBe('NOT_FOUND');
    const intruder = uuid();
    expect(await codeOf(b, upsert('workoutExercise', intruder, workoutExerciseData(intruder, ids.workout, catalog.bench), LATER))).toBe('PARENT_NOT_FOUND');
    expect(await app.sql`SELECT 1 FROM workout_exercises WHERE id = ${intruder}`).toHaveLength(0);
    expect(await snapshotOfA()).toBe(before);
  });

  it('workoutSet: con el id de A es NOT_FOUND; colgar una nueva del ejercicio de A es PARENT_NOT_FOUND', async () => {
    const before = await snapshotOfA();
    const [bw, bwe] = [uuid(), uuid()];
    await pushOk(b, [upsert('workout', bw, workoutData(bw)), upsert('workoutExercise', bwe, workoutExerciseData(bwe, bw, catalog.bench))]);
    expect(await codeOf(b, upsert('workoutSet', ids.workoutSet, workoutSetData(ids.workoutSet, bwe), LATER))).toBe('NOT_FOUND');
    expect(await codeOf(b, remove('workoutSet', ids.workoutSet, LATER))).toBe('NOT_FOUND');
    const intruder = uuid();
    expect(await codeOf(b, upsert('workoutSet', intruder, workoutSetData(intruder, ids.workoutExercise), LATER))).toBe('PARENT_NOT_FOUND');
    expect(await snapshotOfA()).toBe(before);
  });

  it('exercisePref: la de B para el mismo ejercicio es otra fila; un ejercicio propio de A es EXERCISE_NOT_FOUND', async () => {
    const before = await snapshotOfA();
    expect(
      await codeOf(b, upsert('exercisePref', ids.custom, { exerciseId: ids.custom, exerciseSource: 'custom', favorite: true, note: null, aliases: [] }, LATER)),
    ).toBe('EXERCISE_NOT_FOUND');
    const results = await pushOk(b, [upsert('exercisePref', catalog.bench, { exerciseId: catalog.bench, exerciseSource: 'catalog', favorite: false, note: 'nota de B', aliases: [] }, LATER)]);
    expect(results[0]?.status).toBe('applied');
    expect(await snapshotOfA()).toBe(before);
    const rows = await app.sql<{ user_id: string; note: string }[]>`SELECT user_id, note FROM exercise_prefs WHERE exercise_id = ${catalog.bench} ORDER BY note`;
    expect(rows.map((r) => [r.user_id, r.note])).toEqual([[aId, 'nota de A'], [bId, 'nota de B']]);
  });

  it('userSettings: con el userId de A es NOT_FOUND; los de B son independientes', async () => {
    const before = await snapshotOfA();
    const settings = { weightUnit: 'kg', theme: 'dark', equipment: [], myGymEnabled: false };
    expect(await codeOf(b, upsert('userSettings', aId, settings, LATER))).toBe('NOT_FOUND');
    expect((await pushOk(b, [upsert('userSettings', bId, settings, LATER)]))[0]?.status).toBe('applied');
    expect(await snapshotOfA()).toBe(before);
    expect((await app.sql`SELECT weight_unit FROM user_settings WHERE user_id = ${aId}`)[0]?.weight_unit).toBe('lb');
  });

  it('referencias a ejercicios propios de A desde sesiones y rutinas de B: EXERCISE_NOT_FOUND', async () => {
    const [bw, bwe, br] = [uuid(), uuid(), uuid()];
    await pushOk(b, [upsert('workout', bw, workoutData(bw))]);
    expect(await codeOf(b, upsert('workoutExercise', bwe, workoutExerciseData(bwe, bw, ids.custom, { exerciseSource: 'custom' }), LATER))).toBe('EXERCISE_NOT_FOUND');
    expect(await codeOf(b, upsert('routine', br, routineData(br, [{ exerciseId: ids.custom, exerciseSource: 'custom' }]), LATER))).toBe('EXERCISE_NOT_FOUND');
  });

  it('un lote de B con ids de A mezclados con los suyos rechaza solo lo ajeno', async () => {
    const own = uuid();
    const results = await pushOk(b, [
      upsert('customExercise', ids.custom, customExerciseData(ids.custom), LATER),
      upsert('customExercise', own, customExerciseData(own), LATER),
      remove('workout', ids.workout, LATER),
    ]);
    expect(results.map((r) => r.code ?? r.status)).toEqual(['NOT_FOUND', 'applied', 'NOT_FOUND']);
  });
});

describe('lectura: el pull solo trae lo propio', () => {
  it('B (sin datos) no recibe nada de A, y cada uno solo ve lo suyo tras escribir', async () => {
    const empty = await pull(b);
    expect(empty.changes).toEqual([]);
    const bCustom = uuid();
    await pushOk(b, [upsert('customExercise', bCustom, customExerciseData(bCustom, { name: 'Solo de B' }), LATER)]);
    const bAll = await pullAll(b);
    expect(bAll.map((c) => c.id)).toEqual([bCustom]);
    const aAll = await pullAll(a);
    expect(aAll.map((c) => c.id)).not.toContain(bCustom);
    expect(aAll).toHaveLength(7);
  });

  it('el cursor de A no sirve para leer a B ni al reves (los seq son globales pero el filtro es por usuario)', async () => {
    const bCustom = uuid();
    await pushOk(b, [upsert('customExercise', bCustom, customExerciseData(bCustom), LATER)]);
    const viaZero = await pull(a, 'cursor=0');
    expect(viaZero.changes.some((c) => c.id === bCustom)).toBe(false);
  });

  it('un mutationId de A no revela ni afecta a B', async () => {
    const mutationId = uuid();
    const c = uuid();
    await pushOk(a, [upsert('customExercise', c, customExerciseData(c), LATER, mutationId)]);
    const d = uuid();
    expect((await pushOk(b, [upsert('customExercise', d, customExerciseData(d), LATER, mutationId)]))[0]?.status).toBe('applied');
  });
});

describe('borrar la cuenta (I-1, CA-37)', () => {
  it('DELETE /me de B se lleva todo lo suyo y deja lo de A intacto', async () => {
    const bCustom = uuid();
    const [bw, bwe, bws] = [uuid(), uuid(), uuid()];
    await pushOk(b, [
      upsert('customExercise', bCustom, customExerciseData(bCustom)),
      upsert('workout', bw, workoutData(bw)),
      upsert('workoutExercise', bwe, workoutExerciseData(bwe, bw, catalog.bench)),
      upsert('workoutSet', bws, workoutSetData(bws, bwe)),
      upsert('userSettings', bId, { weightUnit: 'lb', theme: 'dark', equipment: [], myGymEnabled: false }),
    ]);
    const before = await snapshotOfA();
    expect((await b.delete('/me', { password: 'una-clave-larga-123' })).status).toBe(204);
    for (const table of [...TABLES, 'applied_mutations', 'devices']) {
      expect(await app.sql.unsafe(`SELECT 1 FROM ${table} WHERE user_id = '${bId}'`), table).toHaveLength(0);
    }
    expect(await snapshotOfA()).toBe(before);
  });
});

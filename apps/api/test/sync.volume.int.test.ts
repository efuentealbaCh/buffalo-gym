import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Client, freshDb, memberClient, ownerClient, startApp, startPostgres, stopPostgres, type PgHarness, type TestApp } from './auth.helpers.ts';
import {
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

const OPEN_RATE = { userPerMin: 100_000, ipPerMin: 100_000, authIpPerMin: 100_000 };
const VOLUME = { workouts: 2, exercisesPerWorkout: 2, setsPerExercise: 2, shareEvents: 5000 };

beforeAll(async () => {
  pg = await startPostgres();
}, 120_000);
afterAll(() => stopPostgres(pg));
afterEach(() => app.close());

async function boot(volume: Partial<typeof VOLUME> = {}): Promise<void> {
  app = await startApp(await freshDb(pg), { rateLimit: OPEN_RATE, volume: { ...VOLUME, ...volume } });
  owner = await ownerClient(app);
  catalog = await seedCatalog(app.sql);
}
beforeEach(() => boot());

describe('topes de volumen por persona (S-03)', () => {
  it('sesiones: la tercera sobra con LIMIT_EXCEEDED {workouts, max}, actualizar una existente sirve y borrar libera lugar', async () => {
    const [a, b, c] = [uuid(), uuid(), uuid()];
    const results = await pushOk(owner, [
      upsert('workout', a, workoutData(a)),
      upsert('workout', b, workoutData(b)),
      upsert('workout', c, workoutData(c)),
      upsert('workout', a, workoutData(a, { notes: 'editada' })),
    ]);
    expect(results.map((r) => r.status)).toEqual(['applied', 'applied', 'rejected', 'applied']);
    expect(results[2]).toMatchObject({ code: 'LIMIT_EXCEEDED', details: { limit: 'workouts', max: 2 } });
    expect(await app.sql`SELECT 1 FROM workouts`).toHaveLength(2);
    await pushOk(owner, [remove('workout', a)]);
    expect((await pushOk(owner, [upsert('workout', c, workoutData(c))]))[0]?.status).toBe('applied');
  });

  it('el tope es por persona: el de una no limita a otra', async () => {
    const ana = await memberClient(app, owner);
    const [a, b, x] = [uuid(), uuid(), uuid()];
    await pushOk(owner, [upsert('workout', a, workoutData(a)), upsert('workout', b, workoutData(b))]);
    expect((await pushOk(ana, [upsert('workout', x, workoutData(x))]))[0]?.status).toBe('applied');
  });

  it('ejercicios por sesion: el tercero de una sesion sobra y otra sesion no se afecta', async () => {
    const [w1, w2] = [uuid(), uuid()];
    const ids = [uuid(), uuid(), uuid(), uuid()];
    const results = await pushOk(owner, [
      upsert('workout', w1, workoutData(w1)),
      upsert('workout', w2, workoutData(w2)),
      upsert('workoutExercise', ids[0]!, workoutExerciseData(ids[0]!, w1, catalog.bench)),
      upsert('workoutExercise', ids[1]!, workoutExerciseData(ids[1]!, w1, catalog.bench, { position: 1 })),
      upsert('workoutExercise', ids[2]!, workoutExerciseData(ids[2]!, w1, catalog.bench, { position: 2 })),
      upsert('workoutExercise', ids[3]!, workoutExerciseData(ids[3]!, w2, catalog.bench)),
      upsert('workoutExercise', ids[0]!, workoutExerciseData(ids[0]!, w1, catalog.bench, { restS: 30 })),
    ]);
    expect(results.map((r) => r.status)).toEqual(['applied', 'applied', 'applied', 'applied', 'rejected', 'applied', 'applied']);
    expect(results[4]).toMatchObject({ code: 'LIMIT_EXCEEDED', details: { limit: 'exercisesPerWorkout', max: 2 } });
  });

  it('series por ejercicio: la tercera sobra', async () => {
    const [w, we] = [uuid(), uuid()];
    const sets = [uuid(), uuid(), uuid()];
    const results = await pushOk(owner, [
      upsert('workout', w, workoutData(w)),
      upsert('workoutExercise', we, workoutExerciseData(we, w, catalog.bench)),
      ...sets.map((id, i) => upsert('workoutSet', id, workoutSetData(id, we, { position: i }))),
    ]);
    expect(results.map((r) => r.status)).toEqual(['applied', 'applied', 'applied', 'applied', 'rejected']);
    expect(results[4]).toMatchObject({ code: 'LIMIT_EXCEEDED', details: { limit: 'setsPerExercise', max: 2 } });
  });

  it('reenviar la mutacion rechazada repite el rechazo con el mismo detalle', async () => {
    const [a, b, c] = [uuid(), uuid(), uuid()];
    await pushOk(owner, [upsert('workout', a, workoutData(a)), upsert('workout', b, workoutData(b))]);
    const rejected = upsert('workout', c, workoutData(c));
    await pushOk(owner, [rejected]);
    const again = await pushOk(owner, [rejected]);
    expect(again[0]).toMatchObject({ status: 'rejected', code: 'LIMIT_EXCEEDED', details: { limit: 'workouts', max: 2 } });
  });

  it('con los valores por defecto un uso real no choca (sesion de 100 series en un ejercicio)', async () => {
    await app.close();
    app = await startApp(await freshDb(pg), { rateLimit: OPEN_RATE });
    owner = await ownerClient(app);
    catalog = await seedCatalog(app.sql);
    const [w, we] = [uuid(), uuid()];
    const sets = Array.from({ length: 100 }, (_, i) => {
      const id = uuid();
      return upsert('workoutSet', id, workoutSetData(id, we, { position: i }));
    });
    const results = await pushOk(owner, [
      upsert('workout', w, workoutData(w)),
      upsert('workoutExercise', we, workoutExerciseData(we, w, catalog.bench)),
      ...sets,
    ]);
    expect(results.every((r) => r.status === 'applied')).toBe(true);
  });
});

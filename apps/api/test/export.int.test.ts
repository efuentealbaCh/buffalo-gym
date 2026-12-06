/**
 * Exportar y borrar (CA-36, CA-37, AQ-11). La exportacion la arma el cliente desde su copia local; el
 * servidor garantiza que un dispositivo nuevo puede reconstruir TODO desde el pull, con los pesos como
 * se ingresaron, y que borrar la cuenta se lleva todo lo del servidor.
 */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { PASSWORD, freshDb, ownerClient, startApp, startPostgres, stopPostgres, type Client, type PgHarness, type TestApp } from './auth.helpers.ts';
import {
  customExerciseData,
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
let owner: Client;
let userId: string;
let catalog: SeededCatalog;

beforeAll(async () => {
  pg = await startPostgres();
}, 120_000);
afterAll(() => stopPostgres(pg));
beforeEach(async () => {
  app = await startApp(await freshDb(pg), { rateLimit: { userPerMin: 100_000, ipPerMin: 100_000, authIpPerMin: 100_000 } });
  app.clock.now = new Date('2026-12-07T00:00:00.000Z');
  owner = await ownerClient(app);
  userId = (await owner.get('/me')).body.user.id;
  catalog = await seedCatalog(app.sql);
});
afterEach(() => app.close());

describe('exportar: el pull desde cero reconstruye todo lo del usuario', () => {
  it('series en kg y en lb, notas, preferencias, rutinas y ajustes, con el peso tal como se ingreso', async () => {
    const [c, r, w, we, s1, s2] = [uuid(), uuid(), uuid(), uuid(), uuid(), uuid()];
    await pushOk(owner, [
      upsert('customExercise', c, customExerciseData(c)),
      upsert('exercisePref', catalog.bench, { exerciseId: catalog.bench, exerciseSource: 'catalog', favorite: true, note: 'Codos a 45°', aliases: ['banca'] }),
      upsert('userSettings', userId, { weightUnit: 'lb', theme: 'system', equipment: ['barbell', 'bench'], myGymEnabled: true }),
      upsert('routine', r, routineData(r, [{ exerciseId: c, exerciseSource: 'custom' }], { notes: 'Lunes' })),
      upsert('workout', w, workoutData(w, { notes: 'Buen dia', status: 'finished', endedAt: '2026-12-06T13:00:00.000Z' })),
      upsert('workoutExercise', we, workoutExerciseData(we, w, catalog.bench)),
      upsert('workoutSet', s1, workoutSetData(s1, we, { weight: { amount: 135, unit: 'lb' }, reps: 8 })),
      upsert('workoutSet', s2, workoutSetData(s2, we, { weight: { amount: 62.5, unit: 'kg' }, reps: 5, position: 1 })),
    ]);
    await pushOk(owner, [remove('routine', r)]);

    const all = await pullAll(owner);
    const byId = new Map(all.map((ch) => [ch.id, ch]));
    expect(byId.get(s1)?.data.weight).toEqual({ amount: 135, unit: 'lb' });
    expect(byId.get(s2)?.data.weight).toEqual({ amount: 62.5, unit: 'kg' });
    expect(byId.get(catalog.bench)?.data.note).toBe('Codos a 45°');
    expect(byId.get(userId)?.data).toMatchObject({ weightUnit: 'lb', theme: 'system', myGymEnabled: true });
    expect(byId.get(w)?.data).toMatchObject({ notes: 'Buen dia', status: 'finished' });
    expect(byId.get(r)?.deleted).toBe(true);
    // Nada de otra persona ni de la base de catalogo se mezcla.
    expect(all).toHaveLength(8);
    // Los pesos canonicos exactos salen de la base, para que el export del cliente los iguale.
    const kgs = (await app.sql<{ weight_kg: string }[]>`SELECT weight_kg FROM workout_sets ORDER BY position`).map((row) => Number(row.weight_kg));
    expect(kgs).toEqual([61.23496995, 62.5]);
  });
});

describe('borrar la cuenta', () => {
  it('con la clave correcta borra todos los datos sincronizados y las huellas de idempotencia', async () => {
    const [c, w] = [uuid(), uuid()];
    await pushOk(owner, [upsert('customExercise', c, customExerciseData(c)), upsert('workout', w, workoutData(w))]);
    // El dueño con otras cuentas debe traspasar antes; aqui es la unica cuenta.
    const wrong = await owner.delete('/me', { password: 'incorrecta-123' });
    expect(wrong.status).toBe(401);
    expect(await app.sql`SELECT 1 FROM custom_exercises`).toHaveLength(1);
    expect((await owner.delete('/me', { password: PASSWORD })).status).toBe(204);
    for (const table of ['custom_exercises', 'exercise_prefs', 'user_settings', 'routines', 'workouts', 'workout_exercises', 'workout_sets', 'applied_mutations', 'devices', 'auth_sessions']) {
      expect(await app.sql.unsafe(`SELECT 1 FROM ${table}`), table).toHaveLength(0);
    }
    expect((await owner.get('/sync/pull')).status).toBe(401);
  });
});

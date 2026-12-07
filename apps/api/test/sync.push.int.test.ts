import { pullResponseSchema, pushResponseSchema } from '@app/shared';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Client, freshDb, memberClient, ownerClient, startApp, startPostgres, stopPostgres, type PgHarness, type TestApp } from './auth.helpers.ts';
import {
  customExerciseData,
  pull,
  pullAll,
  push,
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

const NOW = new Date('2026-12-07T00:00:00.000Z');
const OPEN_LIMITS = { userPerMin: 100_000, ipPerMin: 100_000, authIpPerMin: 100_000 };

beforeAll(async () => {
  pg = await startPostgres();
}, 120_000);
afterAll(() => stopPostgres(pg));

async function boot(overrides: Parameters<typeof startApp>[1] = {}): Promise<void> {
  app = await startApp(await freshDb(pg), { rateLimit: OPEN_LIMITS, ...overrides });
  app.clock.now = NOW;
  owner = await ownerClient(app);
  userId = (await owner.get('/me')).body.user.id;
  catalog = await seedCatalog(app.sql);
}
beforeEach(() => boot());
afterEach(() => app.close());

const statuses = (results: { status: string }[]) => results.map((r) => r.status);

describe('POST /sync/push: las 7 entidades y su pull', () => {
  it('aplica una mutacion de cada entidad y el pull las devuelve segun el contrato', async () => {
    const [w, we, ws, r, c] = [uuid(), uuid(), uuid(), uuid(), uuid()];
    const results = await pushOk(owner, [
      upsert('customExercise', c, customExerciseData(c)),
      upsert('exercisePref', catalog.bench, { exerciseId: catalog.bench, exerciseSource: 'catalog', favorite: true, note: 'Agarre medio', aliases: ['banca'] }),
      upsert('userSettings', userId, { weightUnit: 'lb', theme: 'light', equipment: ['barbell'], myGymEnabled: true }),
      upsert('routine', r, routineData(r, [{ exerciseId: catalog.bench, exerciseSource: 'catalog', target: { sets: 3, reps: 8, weight: { amount: 135, unit: 'lb' } }, restS: 90 }])),
      upsert('workout', w, workoutData(w, { routineId: r, routineName: 'Empuje' })),
      upsert('workoutExercise', we, workoutExerciseData(we, w, catalog.bench, { restS: 90 })),
      upsert('workoutSet', ws, workoutSetData(ws, we, { weight: { amount: 135, unit: 'lb' }, distanceM: 12.5 })),
    ]);
    expect(statuses(results)).toEqual(Array(7).fill('applied'));
    pushResponseSchema.parse({ results });

    const page = await pull(owner);
    pullResponseSchema.parse(page);
    expect(page.catalogVersion).toBe(catalog.version);
    expect(page.hasMore).toBe(false);
    const byEntity = Object.fromEntries(page.changes.map((ch) => [ch.entity, ch]));
    expect(Object.keys(byEntity).sort()).toEqual(['customExercise', 'exercisePref', 'routine', 'userSettings', 'workout', 'workoutExercise', 'workoutSet']);
    expect(byEntity.userSettings?.id).toBe(userId);
    expect(byEntity.userSettings?.data).toEqual({ weightUnit: 'lb', theme: 'light', equipment: ['barbell'], myGymEnabled: true });
    expect(byEntity.exercisePref?.id).toBe(catalog.bench);
    expect(byEntity.exercisePref?.data).toEqual({ exerciseId: catalog.bench, exerciseSource: 'catalog', favorite: true, note: 'Agarre medio', aliases: ['banca'] });
    expect(byEntity.customExercise?.data).toEqual(customExerciseData(c));
    expect(byEntity.routine?.data.items[0]).toMatchObject({ exerciseId: catalog.bench, restS: 90, target: { sets: 3, reps: 8, weight: { amount: 135, unit: 'lb' } } });
    expect(byEntity.workout?.data).toEqual(workoutData(w, { routineId: r, routineName: 'Empuje' }));
    expect(byEntity.workoutExercise?.data).toMatchObject({ workoutId: w, exerciseId: catalog.bench, restS: 90 });
    expect(byEntity.workoutSet?.data).toEqual(workoutSetData(ws, we, { weight: { amount: 135, unit: 'lb' }, distanceM: 12.5 }));
    expect(page.changes.every((ch) => !ch.deleted)).toBe(true);
    expect(page.changes.map((ch) => ch.seq)).toEqual([...page.changes.map((ch) => ch.seq)].sort((a, b) => a - b));
  });

  it('exige sesion, JSON valido y respeta no-store', async () => {
    const anon = new Client(app);
    expect((await push(anon, [])).status).toBe(401);
    expect((await anon.get('/sync/pull')).status).toBe(401);
    const ok = await push(owner, []);
    expect(ok.status).toBe(200);
    expect(ok.body).toEqual({ results: [] });
    expect(ok.headers.get('cache-control')).toBe('no-store');
    expect((await owner.post('/sync/push', { mutations: 'x' })).body.error.code).toBe('VALIDATION_FAILED');
    expect((await owner.post('/sync/push', {})).status).toBe(400);
  });

  it('rechaza mas de 500 mutaciones y mas de 1 MB', async () => {
    const many = Array.from({ length: 501 }, () => remove('routine', uuid()));
    expect((await push(owner, many)).body.error.code).toBe('VALIDATION_FAILED');
    const fat = upsert('routine', uuid(), { ...routineData(uuid()), padding: 'x'.repeat(1_100_000) });
    const res = await push(owner, [fat]);
    expect(res.status).toBe(413);
    expect(res.body.error.code).toBe('PAYLOAD_TOO_LARGE');
    // 500 exactas si caben.
    expect((await push(owner, many.slice(0, 500))).status).toBe(200);
  });
});

describe('idempotencia y reintentos (CA-27)', () => {
  it('reenviar el mismo lote devuelve duplicate y no duplica filas', async () => {
    const [c, r] = [uuid(), uuid()];
    const batch = [upsert('customExercise', c, customExerciseData(c)), upsert('routine', r, routineData(r))];
    expect(statuses(await pushOk(owner, batch))).toEqual(['applied', 'applied']);
    expect(statuses(await pushOk(owner, batch))).toEqual(['duplicate', 'duplicate']);
    expect(await app.sql`SELECT 1 FROM custom_exercises`).toHaveLength(1);
    expect(await app.sql`SELECT 1 FROM routines`).toHaveLength(1);
    expect(await pullAll(owner)).toHaveLength(2);
  });

  it('cada push purga las marcas de idempotencia de TODAS las personas con mas de 30 dias, y solo esas', async () => {
    const member = await memberClient(app, owner);
    const memberId = (await member.get('/me')).body.user.id as string;
    const day = 86_400_000;
    const mark = (user: string, id: string, ageDays: number) =>
      app.sql`INSERT INTO applied_mutations (user_id, mutation_id, status, applied_at)
              VALUES (${user}, ${id}, 'applied', ${new Date(NOW.getTime() - ageDays * day)})`;
    const [oldOwn, oldOther, freshOther, edge] = [uuid(), uuid(), uuid(), uuid()];
    await mark(userId, oldOwn, 31);
    await mark(memberId, oldOther, 45);
    await mark(memberId, freshOther, 29);
    await mark(memberId, edge, 30); // justo en el limite: aun no es mas vieja que 30 dias
    // Empuja SOLO el dueno, con un lote vacio: la purga no depende de que haya mutaciones.
    await pushOk(owner, []);
    const left = (await app.sql<{ mutation_id: string }[]>`SELECT mutation_id FROM applied_mutations`).map((r) => r.mutation_id);
    expect(left.sort()).toEqual([freshOther, edge].sort());
  });

  it('el mismo mutationId dos veces en un lote: la segunda es duplicate', async () => {
    const c = uuid();
    const m = upsert('customExercise', c, customExerciseData(c));
    expect(statuses(await pushOk(owner, [m, m]))).toEqual(['applied', 'duplicate']);
  });

  it('un mutationId stale tambien se reconoce como duplicate al reintentar', async () => {
    const c = uuid();
    await pushOk(owner, [upsert('customExercise', c, customExerciseData(c), '2026-12-06T12:10:00.000Z')]);
    const old = upsert('customExercise', c, customExerciseData(c, { name: 'Viejo' }), '2026-12-06T12:00:00.000Z');
    expect(statuses(await pushOk(owner, [old]))).toEqual(['stale']);
    expect(statuses(await pushOk(owner, [old]))).toEqual(['duplicate']);
  });

  it('repetir una mutacion rechazada repite el mismo rechazo y codigo, aunque ahora cupiera', async () => {
    await app.close();
    await boot({ limits: { customExercises: 1, routines: 100, noteChars: 1000, pendingInvitations: 5 } });
    const [a, b] = [uuid(), uuid()];
    await pushOk(owner, [upsert('customExercise', a, customExerciseData(a))]);
    const second = upsert('customExercise', b, customExerciseData(b));
    const first = (await pushOk(owner, [second]))[0];
    expect(first).toMatchObject({ status: 'rejected', code: 'LIMIT_EXCEEDED', details: { limit: 'customExercises', max: 1 } });
    await pushOk(owner, [remove('customExercise', a)]);
    expect((await pushOk(owner, [second]))[0]).toEqual(first);
    expect(await app.sql`SELECT 1 FROM custom_exercises WHERE id = ${b}`).toHaveLength(0);
  });

  it('dos pushes simultaneos con el mismo mutationId aplican una sola vez', async () => {
    const c = uuid();
    const m = upsert('customExercise', c, customExerciseData(c));
    const second = new Client(app);
    await second.login('dueno');
    const [r1, r2] = await Promise.all([pushOk(owner, [m]), pushOk(second, [m])]);
    expect([r1[0]?.status, r2[0]?.status].sort()).toEqual(['applied', 'duplicate']);
    expect(await app.sql`SELECT 1 FROM custom_exercises`).toHaveLength(1);
  });

  it('pushes simultaneos del mismo usuario no pierden filas ni saltan el cursor', async () => {
    const second = new Client(app);
    await second.login('dueno');
    const batch = (prefix: string) =>
      Array.from({ length: 15 }, (_, i) => {
        const id = uuid();
        return upsert('customExercise', id, customExerciseData(id, { name: `${prefix}${i}` }));
      });
    const outcomes = await Promise.all([pushOk(owner, batch('a')), pushOk(second, batch('b'))]);
    expect(outcomes.flat().map((r) => r.status)).toEqual(Array(30).fill('applied'));
    expect(await app.sql`SELECT 1 FROM custom_exercises`).toHaveLength(30);
    let cursor = 0;
    const seen = new Set<string>();
    for (;;) {
      const page = await pull(owner, `cursor=${cursor}&limit=4`);
      page.changes.forEach((ch) => seen.add(ch.id));
      cursor = page.cursor;
      if (!page.hasMore) break;
    }
    expect(seen.size).toBe(30);
  });

  it('el mutationId no se comparte entre personas', async () => {
    const other = await memberOf();
    const mutationId = uuid();
    const c = uuid();
    const shared = upsert('customExercise', c, customExerciseData(c), undefined, mutationId);
    const d = uuid();
    const same = upsert('customExercise', d, customExerciseData(d), undefined, mutationId);
    expect(statuses(await pushOk(owner, [shared]))).toEqual(['applied']);
    expect(statuses(await pushOk(other, [same]))).toEqual(['applied']);
  });

  it('los registros de idempotencia de mas de 30 dias se purgan al empujar; los recientes quedan', async () => {
    const old = uuid();
    const recent = uuid();
    const day = 86_400_000;
    await app.sql`
      INSERT INTO applied_mutations (user_id, mutation_id, status, applied_at) VALUES
        (${userId}, ${old}, 'applied', ${new Date(NOW.getTime() - 31 * day)}),
        (${userId}, ${recent}, 'applied', ${new Date(NOW.getTime() - 29 * day)})`;
    await pushOk(owner, []);
    const left = (await app.sql<{ mutation_id: string }[]>`SELECT mutation_id FROM applied_mutations`).map((r) => r.mutation_id);
    expect(left).toContain(recent);
    expect(left).not.toContain(old);
  });
});

describe('ultima escritura gana (LWW) y reloj', () => {
  it('una edicion mas vieja es stale y no cambia nada; una igual o mas nueva se aplica', async () => {
    const c = uuid();
    await pushOk(owner, [upsert('customExercise', c, customExerciseData(c, { name: 'v10' }), '2026-12-06T12:10:00.000Z')]);
    expect(statuses(await pushOk(owner, [upsert('customExercise', c, customExerciseData(c, { name: 'v05' }), '2026-12-06T12:05:00.000Z')]))).toEqual(['stale']);
    expect((await app.sql`SELECT name FROM custom_exercises WHERE id = ${c}`)[0]?.name).toBe('v10');
    expect(statuses(await pushOk(owner, [upsert('customExercise', c, customExerciseData(c, { name: 'v10b' }), '2026-12-06T12:10:00.000Z')]))).toEqual(['applied']);
    expect(statuses(await pushOk(owner, [upsert('customExercise', c, customExerciseData(c, { name: 'v20' }), '2026-12-06T12:20:00.000Z')]))).toEqual(['applied']);
    expect((await app.sql`SELECT name FROM custom_exercises WHERE id = ${c}`)[0]?.name).toBe('v20');
  });

  it('un reloj adelantado mas de 5 min se recorta a la hora del servidor; hasta 5 min se respeta', async () => {
    const [far, near] = [uuid(), uuid()];
    const nearAt = new Date(NOW.getTime() + 4 * 60_000).toISOString();
    await pushOk(owner, [
      upsert('customExercise', far, customExerciseData(far), new Date(NOW.getTime() + 3_600_000).toISOString()),
      upsert('customExercise', near, customExerciseData(near), nearAt),
    ]);
    const rows = await app.sql<{ id: string; client_updated_at: Date }[]>`SELECT id, client_updated_at FROM custom_exercises`;
    expect(rows.find((r) => r.id === far)?.client_updated_at.toISOString()).toBe(NOW.toISOString());
    expect(rows.find((r) => r.id === near)?.client_updated_at.toISOString()).toBe(nearAt);
    // Un reloj adelantado no gana para siempre: una edicion real posterior lo pisa.
    const later = new Date(NOW.getTime() + 60_000).toISOString();
    expect(statuses(await pushOk(owner, [upsert('customExercise', far, customExerciseData(far, { name: 'Real' }), later)]))).toEqual(['applied']);
  });
});

describe('lapidas (borrado) y cascada', () => {
  async function workoutTree() {
    const [w, we1, we2, s1, s2, s3] = [uuid(), uuid(), uuid(), uuid(), uuid(), uuid()];
    await pushOk(owner, [
      upsert('workout', w, workoutData(w)),
      upsert('workoutExercise', we1, workoutExerciseData(we1, w, catalog.bench)),
      upsert('workoutExercise', we2, workoutExerciseData(we2, w, catalog.squat, { position: 1 })),
      upsert('workoutSet', s1, workoutSetData(s1, we1)),
      upsert('workoutSet', s2, workoutSetData(s2, we1, { position: 1 })),
      upsert('workoutSet', s3, workoutSetData(s3, we2)),
    ]);
    return { w, we1, we2, s1, s2, s3 };
  }

  it('borrar una sesion pone lapida a sus ejercicios y series, y el pull las lleva', async () => {
    const t = await workoutTree();
    const before = (await pull(owner)).cursor;
    expect(statuses(await pushOk(owner, [remove('workout', t.w)]))).toEqual(['applied']);
    const page = await pull(owner, `cursor=${before}`);
    expect(page.changes.map((c) => c.id).sort()).toEqual([t.w, t.we1, t.we2, t.s1, t.s2, t.s3].sort());
    expect(page.changes.every((c) => c.deleted && c.data === undefined)).toBe(true);
    expect(await app.sql`SELECT 1 FROM workout_sets WHERE deleted_at IS NULL`).toHaveLength(0);
  });

  it('borrar un ejercicio de sesion borra solo sus series; la sesion y el otro ejercicio siguen', async () => {
    const t = await workoutTree();
    await pushOk(owner, [remove('workoutExercise', t.we1)]);
    const live = (await app.sql<{ id: string }[]>`SELECT id FROM workout_sets WHERE deleted_at IS NULL`).map((r) => r.id);
    expect(live).toEqual([t.s3]);
    expect(await app.sql`SELECT 1 FROM workouts WHERE deleted_at IS NULL`).toHaveLength(1);
    expect(await app.sql`SELECT 1 FROM workout_exercises WHERE deleted_at IS NULL`).toHaveLength(1);
  });

  it('una lapida gana a cualquier upsert posterior de la misma fila, y a los de sus hijos', async () => {
    const t = await workoutTree();
    await pushOk(owner, [remove('workout', t.w)]);
    const later = new Date(NOW.getTime() - 1000).toISOString();
    expect(statuses(await pushOk(owner, [upsert('workout', t.w, workoutData(t.w, { notes: 'revivo' }), later)]))).toEqual(['stale']);
    const ns = uuid();
    expect(statuses(await pushOk(owner, [upsert('workoutSet', ns, workoutSetData(ns, t.we1), later)]))).toEqual(['stale']);
    const ne = uuid();
    expect(statuses(await pushOk(owner, [upsert('workoutExercise', ne, workoutExerciseData(ne, t.w, catalog.bench), later)]))).toEqual(['stale']);
    expect(await app.sql`SELECT 1 FROM workouts WHERE deleted_at IS NULL`).toHaveLength(0);
    expect(await app.sql`SELECT 1 FROM workout_sets WHERE id = ${ns}`).toHaveLength(0);
    expect(await app.sql`SELECT 1 FROM workout_exercises WHERE id = ${ne}`).toHaveLength(0);
  });

  it('borrar dos veces es stale; borrar algo que no existe es NOT_FOUND', async () => {
    const c = uuid();
    await pushOk(owner, [upsert('customExercise', c, customExerciseData(c))]);
    expect(statuses(await pushOk(owner, [remove('customExercise', c)]))).toEqual(['applied']);
    expect(statuses(await pushOk(owner, [remove('customExercise', c)]))).toEqual(['stale']);
    expect((await pushOk(owner, [remove('customExercise', uuid())]))[0]).toMatchObject({ status: 'rejected', code: 'NOT_FOUND' });
  });

  it('exercisePref no se borra: delete es VALIDATION_FAILED y no bloquea el resto del lote', async () => {
    const [c, w] = [uuid(), uuid()];
    const pref = { exerciseId: c, exerciseSource: 'custom', favorite: true, note: 'Agarre', aliases: ['remo'] };
    await pushOk(owner, [upsert('customExercise', c, customExerciseData(c)), upsert('exercisePref', c, pref)]);
    const del = remove('exercisePref', c);
    const results = await pushOk(owner, [
      remove('exercisePref', catalog.bench), // tampoco existe: igual es un rechazo de contrato, no NOT_FOUND
      del,
      upsert('workout', w, workoutData(w)),
    ]);
    expect(results.map((r) => r.status)).toEqual(['rejected', 'rejected', 'applied']);
    expect(results.slice(0, 2).map((r) => r.code)).toEqual(['VALIDATION_FAILED', 'VALIDATION_FAILED']);
    // La fila sigue viva y sin lapida; el rechazo repetido es idempotente.
    expect(await app.sql`SELECT 1 FROM exercise_prefs WHERE exercise_id = ${c} AND deleted_at IS NULL`).toHaveLength(1);
    expect((await pushOk(owner, [del]))[0]).toMatchObject({ status: 'rejected', code: 'VALIDATION_FAILED' });
    expect((await pullAll(owner)).filter((ch) => ch.entity === 'exercisePref')).toMatchObject([{ id: c, deleted: false }]);
    // «Quitar» la preferencia es un upsert con valores por defecto.
    const reset = { exerciseId: c, exerciseSource: 'custom', favorite: false, note: null, aliases: [] };
    expect(statuses(await pushOk(owner, [upsert('exercisePref', c, reset)]))).toEqual(['applied']);
    expect((await pullAll(owner)).find((ch) => ch.entity === 'exercisePref')?.data).toMatchObject(reset);
  });

  it('las lapidas no se purgan: un cursor 0 siempre las recibe', async () => {
    const t = await workoutTree();
    await pushOk(owner, [remove('workout', t.w)]);
    app.clock.now = new Date(NOW.getTime() + 150 * 86_400_000); // antes de que caduque la sesion (180 dias)
    const all = await pullAll(owner);
    expect(all.filter((c) => c.deleted)).toHaveLength(6);
  });
});

describe('referencias y padres', () => {
  it('un ejercicio de sesion o serie sin su padre es PARENT_NOT_FOUND y no crea nada', async () => {
    const [w, we, ws] = [uuid(), uuid(), uuid()];
    const results = await pushOk(owner, [
      upsert('workoutExercise', we, workoutExerciseData(we, w, catalog.bench)),
      upsert('workoutSet', ws, workoutSetData(ws, we)),
    ]);
    expect(results.map((r) => r.code)).toEqual(['PARENT_NOT_FOUND', 'PARENT_NOT_FOUND']);
    expect(await app.sql`SELECT 1 FROM workout_exercises`).toHaveLength(0);
    expect(await app.sql`SELECT 1 FROM workout_sets`).toHaveLength(0);
  });

  it('padre e hijos en el mismo lote, en orden, se aplican; en orden inverso, los hijos se rechazan', async () => {
    const [w, we, ws] = [uuid(), uuid(), uuid()];
    const parentFirst = [
      upsert('workout', w, workoutData(w)),
      upsert('workoutExercise', we, workoutExerciseData(we, w, catalog.bench)),
      upsert('workoutSet', ws, workoutSetData(ws, we)),
    ];
    expect(statuses(await pushOk(owner, [...parentFirst].reverse()))).toEqual(['rejected', 'rejected', 'applied']);
    // Reintentar con otros mutationId, ahora en orden: con el mismo reloj la sesion se reescribe y los hijos entran.
    const again = parentFirst.map((m) => ({ ...m, mutationId: uuid() }));
    expect(statuses(await pushOk(owner, again))).toEqual(['applied', 'applied', 'applied']);
  });

  it('un hijo no se puede cambiar de padre: VALIDATION_FAILED', async () => {
    const [w1, w2, we] = [uuid(), uuid(), uuid()];
    await pushOk(owner, [
      upsert('workout', w1, workoutData(w1)),
      upsert('workout', w2, workoutData(w2)),
      upsert('workoutExercise', we, workoutExerciseData(we, w1, catalog.bench)),
    ]);
    const res = (await pushOk(owner, [upsert('workoutExercise', we, workoutExerciseData(we, w2, catalog.bench), new Date(NOW.getTime() - 1000).toISOString())]))[0];
    expect(res).toMatchObject({ status: 'rejected', code: 'VALIDATION_FAILED' });
    expect((await app.sql`SELECT workout_id FROM workout_exercises WHERE id = ${we}`)[0]?.workout_id).toBe(w1);
  });

  it('EXERCISE_NOT_FOUND: ejercicio de catalogo inexistente o propio que no existe (I-8)', async () => {
    const [w, we1, we2, r, c] = [uuid(), uuid(), uuid(), uuid(), uuid()];
    await pushOk(owner, [upsert('workout', w, workoutData(w))]);
    const ghost = uuid();
    const results = await pushOk(owner, [
      upsert('workoutExercise', we1, workoutExerciseData(we1, w, ghost)),
      upsert('workoutExercise', we2, workoutExerciseData(we2, w, ghost, { exerciseSource: 'custom' })),
      upsert('routine', r, routineData(r, [{ exerciseId: ghost, exerciseSource: 'catalog' }])),
      upsert('exercisePref', ghost, { exerciseId: ghost, exerciseSource: 'catalog', favorite: true, note: null, aliases: [] }),
      upsert('exercisePref', c, { exerciseId: c, exerciseSource: 'custom', favorite: true, note: null, aliases: [] }),
    ]);
    expect(results.map((x) => x.code)).toEqual(Array(5).fill('EXERCISE_NOT_FOUND'));
    expect(await app.sql`SELECT 1 FROM routines`).toHaveLength(0);
    expect(await app.sql`SELECT 1 FROM workout_exercises`).toHaveLength(0);
    expect(await app.sql`SELECT 1 FROM exercise_prefs`).toHaveLength(0);
  });

  it('un ejercicio de catalogo retirado y uno propio ya creado si sirven; el origen debe coincidir', async () => {
    const [w, we1, we2, we3, c] = [uuid(), uuid(), uuid(), uuid(), uuid()];
    await pushOk(owner, [upsert('workout', w, workoutData(w)), upsert('customExercise', c, customExerciseData(c))]);
    const results = await pushOk(owner, [
      upsert('workoutExercise', we1, workoutExerciseData(we1, w, catalog.retired)),
      upsert('workoutExercise', we2, workoutExerciseData(we2, w, c, { exerciseSource: 'custom', position: 1 })),
      // Un id propio declarado como de catalogo (o al reves) no vale.
      upsert('workoutExercise', we3, workoutExerciseData(we3, w, c, { exerciseSource: 'catalog', position: 2 })),
    ]);
    expect(results.map((x) => x.code ?? x.status)).toEqual(['applied', 'applied', 'EXERCISE_NOT_FOUND']);
  });
});

describe('limites por usuario (CA-48): se rechaza lo que excede y nada mas', () => {
  it('ejercicios propios: el tercero sobra, lo demas del lote sigue y actualizar uno existente en el tope sirve', async () => {
    await app.close();
    await boot({ limits: { customExercises: 2, routines: 100, noteChars: 1000, pendingInvitations: 5 } });
    const [a, b, c, w] = [uuid(), uuid(), uuid(), uuid()];
    const results = await pushOk(owner, [
      upsert('customExercise', a, customExerciseData(a)),
      upsert('customExercise', b, customExerciseData(b)),
      upsert('customExercise', c, customExerciseData(c)),
      upsert('workout', w, workoutData(w)),
      upsert('customExercise', a, customExerciseData(a, { name: 'Renombrado' })),
    ]);
    expect(results.map((r) => r.status)).toEqual(['applied', 'applied', 'rejected', 'applied', 'applied']);
    expect(results[2]).toMatchObject({ code: 'LIMIT_EXCEEDED', details: { limit: 'customExercises', max: 2 } });
    expect(await app.sql`SELECT 1 FROM custom_exercises`).toHaveLength(2);
    // Lo ya guardado no se pierde ni se bloquea: borrar uno deja crear otro.
    await pushOk(owner, [remove('customExercise', a)]);
    expect(statuses(await pushOk(owner, [upsert('customExercise', c, customExerciseData(c))]))).toEqual(['applied']);
  });

  it('rutinas: LIMIT_EXCEEDED con {limit: routines, max}', async () => {
    await app.close();
    await boot({ limits: { customExercises: 200, routines: 1, noteChars: 1000, pendingInvitations: 5 } });
    const [a, b] = [uuid(), uuid()];
    const results = await pushOk(owner, [upsert('routine', a, routineData(a)), upsert('routine', b, routineData(b))]);
    expect(results[1]).toMatchObject({ status: 'rejected', code: 'LIMIT_EXCEEDED', details: { limit: 'routines', max: 1 } });
  });

  it('notas: mas de noteChars caracteres (no unidades UTF-16) en pref, rutina o sesion', async () => {
    const [r, w] = [uuid(), uuid()];
    const long = 'a'.repeat(1001);
    const emojis = '😀'.repeat(1000); // 1.000 caracteres, 2.000 unidades UTF-16
    const results = await pushOk(owner, [
      upsert('exercisePref', catalog.bench, { exerciseId: catalog.bench, exerciseSource: 'catalog', favorite: false, note: long, aliases: [] }),
      upsert('routine', r, routineData(r, [], { notes: long })),
      upsert('workout', w, workoutData(w, { notes: long })),
      upsert('exercisePref', catalog.squat, { exerciseId: catalog.squat, exerciseSource: 'catalog', favorite: false, note: emojis, aliases: [] }),
    ]);
    expect(results.slice(0, 3).map((x) => x.details)).toEqual(Array(3).fill({ limit: 'noteChars', max: 1000 }));
    expect(results.slice(0, 3).map((x) => x.code)).toEqual(Array(3).fill('LIMIT_EXCEEDED'));
    expect(results[3]?.status).toBe('applied');
  });
});

describe('validacion de datos', () => {
  it('data invalida, id distinto del de la mutacion o entidad sin data: se rechaza solo esa mutacion', async () => {
    const [a, b, c, d] = [uuid(), uuid(), uuid(), uuid()];
    const results = await pushOk(owner, [
      upsert('customExercise', a, customExerciseData(a, { bodyPart: 'cuello' })),
      upsert('customExercise', b, customExerciseData(uuid())),
      { mutationId: uuid(), entity: 'customExercise', op: 'upsert', id: c, clientUpdatedAt: new Date(NOW.getTime() - 1000).toISOString() },
      upsert('customExercise', d, customExerciseData(d)),
    ]);
    expect(results.map((r) => r.code ?? r.status)).toEqual(['VALIDATION_FAILED', 'VALIDATION_FAILED', 'VALIDATION_FAILED', 'applied']);
  });

  it('userSettings: el id es el de la sesion y no se borra', async () => {
    const results = await pushOk(owner, [
      upsert('userSettings', uuid(), { weightUnit: 'kg', theme: 'dark', equipment: [], myGymEnabled: false }),
      remove('userSettings', userId),
      upsert('userSettings', userId, { weightUnit: 'kg', theme: 'dark', equipment: [], myGymEnabled: false }),
    ]);
    expect(results.map((r) => r.code ?? r.status)).toEqual(['NOT_FOUND', 'VALIDATION_FAILED', 'applied']);
  });

  it('una sesion terminada sin fin se rechaza sola, sin tumbar el lote', async () => {
    const [w1, w2] = [uuid(), uuid()];
    // La sesion terminada necesita fin: lo ataja zod; el rechazo no tumba al resto del lote.
    const results = await pushOk(owner, [
      upsert('workout', w1, workoutData(w1, { status: 'finished', endedAt: null })),
      upsert('workout', w2, workoutData(w2)),
    ]);
    expect(results.map((r) => r.code ?? r.status)).toEqual(['VALIDATION_FAILED', 'applied']);
  });
});

describe('pesos por unidad en el servidor (CA-61 a CA-66, ADR 0010)', () => {
  async function pushSet(weight: unknown) {
    const [w, we, ws] = [uuid(), uuid(), uuid()];
    await pushOk(owner, [upsert('workout', w, workoutData(w)), upsert('workoutExercise', we, workoutExerciseData(we, w, catalog.bench))]);
    const [res] = await pushOk(owner, [upsert('workoutSet', ws, workoutSetData(ws, we, { weight }))]);
    return { res, ws };
  }

  it('135 lb se guarda como se ingreso y la base calcula 61,23496995 kg exacto', async () => {
    const { res, ws } = await pushSet({ amount: 135, unit: 'lb' });
    expect(res?.status).toBe('applied');
    const [row] = await app.sql<{ weight_value: string; weight_unit: string; weight_kg: string }[]>`SELECT weight_value, weight_unit, weight_kg FROM workout_sets WHERE id = ${ws}`;
    expect(Number(row?.weight_value)).toBe(135);
    expect(row?.weight_unit).toBe('lb');
    expect(Number(row?.weight_kg)).toBe(61.23496995);
    const set = (await pullAll(owner)).find((c) => c.id === ws);
    expect(set?.data.weight).toEqual({ amount: 135, unit: 'lb' });
  });

  it('100 kg exactos y 100,25 kg; cambiar la unidad en ajustes no toca las series guardadas', async () => {
    const a = await pushSet({ amount: 100, unit: 'kg' });
    const b = await pushSet({ amount: 100.25, unit: 'kg' });
    expect([a.res?.status, b.res?.status]).toEqual(['applied', 'applied']);
    await pushOk(owner, [upsert('userSettings', userId, { weightUnit: 'lb', theme: 'dark', equipment: [], myGymEnabled: false })]);
    const kgs = (await app.sql<{ weight_kg: string }[]>`SELECT weight_kg FROM workout_sets ORDER BY weight_kg`).map((r) => Number(r.weight_kg));
    expect(kgs).toEqual([100, 100.25]);
    const data = (await pullAll(owner)).filter((c) => c.entity === 'workoutSet').map((c) => c.data.weight);
    expect(data).toContainEqual({ amount: 100, unit: 'kg' });
  });

  it.each([
    ['cero', { amount: 0, unit: 'kg' }],
    ['negativo', { amount: -5, unit: 'kg' }],
    ['kg con 3 decimales', { amount: 100.123, unit: 'kg' }],
    ['lb con 2 decimales', { amount: 135.25, unit: 'lb' }],
    ['mas de 1000 kg', { amount: 1000.01, unit: 'kg' }],
    ['mas de 2204,6 lb', { amount: 2204.7, unit: 'lb' }],
    ['unidad desconocida', { amount: 10, unit: 'st' }],
    ['texto', { amount: '10', unit: 'kg' }],
    ['sin unidad', { amount: 10 }],
  ])('rechaza %s con VALIDATION_FAILED', async (_name, weight) => {
    const { res, ws } = await pushSet(weight);
    expect(res).toMatchObject({ status: 'rejected', code: 'VALIDATION_FAILED' });
    expect(await app.sql`SELECT 1 FROM workout_sets WHERE id = ${ws}`).toHaveLength(0);
  });

  it('acepta los topes: 1000 kg y 2204,6 lb; y una serie sin peso', async () => {
    expect((await pushSet({ amount: 1000, unit: 'kg' })).res?.status).toBe('applied');
    expect((await pushSet({ amount: 2204.6, unit: 'lb' })).res?.status).toBe('applied');
    expect((await pushSet(null)).res?.status).toBe('applied');
  });

  it('el servidor nunca toma kg del cliente: un weightKg extra se ignora', async () => {
    const { res, ws } = await pushSet({ amount: 135, unit: 'lb', kg: 999, weightKg: 999 });
    expect(res?.status).toBe('applied');
    const [row] = await app.sql<{ weight_kg: string }[]>`SELECT weight_kg FROM workout_sets WHERE id = ${ws}`;
    expect(Number(row?.weight_kg)).toBe(61.23496995);
  });
});

describe('estado por dispositivo (CA-71)', () => {
  it('push y pull actualizan lastPushAt, lastPullAt y pendingCount del dispositivo de la sesion', async () => {
    const second = new Client(app);
    await second.login('dueno', undefined, { formFactor: 'tablet', os: 'ipados', appMode: 'browser' });
    await pushOk(owner, []);
    app.clock.now = new Date(NOW.getTime() + 60_000);
    await pull(owner, 'pending=3');
    const devices = (await owner.get('/devices')).body as { current: boolean; lastPushAt: string | null; lastPullAt: string | null; pendingCount: number }[];
    const mine = devices.find((d) => d.current);
    const other = devices.find((d) => !d.current);
    expect(mine).toMatchObject({ lastPushAt: NOW.toISOString(), lastPullAt: new Date(NOW.getTime() + 60_000).toISOString(), pendingCount: 3 });
    expect(other).toMatchObject({ lastPushAt: null, lastPullAt: null, pendingCount: 0 });
  });

  it('un pull sin `pending` conserva el ultimo conteo', async () => {
    await pull(owner, 'pending=5');
    await pull(owner);
    expect(((await owner.get('/devices')).body as { pendingCount: number }[])[0]?.pendingCount).toBe(5);
  });
});

async function memberOf(): Promise<Client> {
  const { memberClient } = await import('./auth.helpers.ts');
  return memberClient(app, owner);
}

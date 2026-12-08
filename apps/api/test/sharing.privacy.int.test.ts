/**
 * Huecos de privacidad de la comparacion (paso 17b): lo que una conexion NO abre (CA-06, CA-55 a CA-59).
 */
import { sharingLogResponseSchema } from '@app/shared';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Client, freshDb, memberClient, ownerClient, PASSWORD, startApp, startPostgres, stopPostgres, type PgHarness, type TestApp } from './auth.helpers.ts';
import { connect, NOW, RATE_OFF, seedWorkout, share, userIdOf } from './sharing.helpers.ts';
import { pullAll, pushOk, remove, seedCatalog, upsert, workoutData, workoutSetData, type SeededCatalog } from './sync.helpers.ts';

let pg: PgHarness;
let app: TestApp;
let a: Client; // quien mira (dueno)
let b: Client; // dueno de los datos
let bId: string;
let catalog: SeededCatalog;
let bWorkout: Awaited<ReturnType<typeof seedWorkout>>;
let connectionId: string;

beforeAll(async () => {
  pg = await startPostgres();
}, 120_000);
afterAll(() => stopPostgres(pg));
afterEach(() => app.close());

beforeEach(async () => {
  app = await startApp(await freshDb(pg), { rateLimit: RATE_OFF });
  app.clock.now = NOW;
  a = await ownerClient(app);
  b = await memberClient(app, a, 'ana', 'Ana');
  bId = await userIdOf(b);
  catalog = await seedCatalog(app.sql);
  bWorkout = await seedWorkout(b, {
    exerciseId: catalog.bench,
    startedAt: '2026-12-01T12:00:00.000Z',
    notes: 'nota privada 🏋️ de Ana',
    sets: [{ weight: { amount: 133.5, unit: 'kg' }, reps: 3 }],
  });
  connectionId = await connect(a, b, 'ana');
  await share(b, connectionId, { records: true, consistency: true });
});

const bRows = async () =>
  JSON.stringify([
    await app.sql`SELECT * FROM workouts WHERE user_id = ${bId} ORDER BY id`,
    await app.sql`SELECT * FROM workout_exercises WHERE user_id = ${bId} ORDER BY id`,
    await app.sql`SELECT * FROM workout_sets WHERE user_id = ${bId} ORDER BY id`,
  ]);
const peerRecord = async (exerciseId: string) => (await a.get(`/compare/${connectionId}/exercises/${exerciseId}`)).body.peer;

describe('una conexion activa con todo compartido no abre la sincronizacion (CA-06, CA-55, CA-57)', () => {
  it('el pull de A no trae ninguna fila de B, y el de B si (control)', async () => {
    const mine = JSON.stringify(await pullAll(a));
    const theirs = JSON.stringify(await pullAll(b));
    for (const needle of [bWorkout.workoutId, bWorkout.setIds[0] as string, 'nota privada', '133.5']) {
      expect(theirs).toContain(needle);
      expect(mine).not.toContain(needle);
    }
  });

  it('A no puede modificar ni borrar nada de B aunque pueda verlo', async () => {
    const before = await bRows();
    const setId = bWorkout.setIds[0] as string;
    const results = await pushOk(a, [
      upsert('workout', bWorkout.workoutId, workoutData(bWorkout.workoutId, { status: 'finished', notes: 'pisada' })),
      upsert('workoutSet', setId, workoutSetData(setId, bWorkout.workoutExerciseId, { reps: 99 })),
      remove('workoutSet', setId),
      remove('workout', bWorkout.workoutId),
    ]);
    expect(results.map((r) => r.status)).toEqual(['rejected', 'rejected', 'rejected', 'rejected']);
    expect(await bRows()).toBe(before);
  });
});

describe('ejercicio oculto: no se salta cambiando la forma de pedirlo (CA-53, CA-54)', () => {
  it('con el id en mayusculas sigue sin verse', async () => {
    expect((await peerRecord(catalog.bench.toUpperCase())).record).not.toBeNull(); // control
    await share(b, connectionId, { records: true, hiddenExerciseIds: [catalog.bench] });
    expect(await peerRecord(catalog.bench.toUpperCase())).toEqual({ shared: true, record: null });
  });
});

describe('cuenta borrada o desactivada (CA-58)', () => {
  it('si B borra su propia cuenta, A no ve nada, queda el aviso sin nombre y el registro de A se conserva', async () => {
    await share(a, connectionId, { records: true });
    expect((await b.delete('/me', { password: PASSWORD })).status).toBe(204);

    expect((await a.get(`/compare/${connectionId}/consistency`)).status).toBe(404);
    expect((await a.get(`/compare/${connectionId}/exercises/${catalog.bench}`)).status).toBe(404);
    const list = (await a.get('/connections')).body;
    expect(list.connections).toEqual([]);
    expect(list.notices.map((n: { peerDisplayName: string | null }) => n.peerDisplayName)).toEqual([null]);
    expect(JSON.stringify(list)).not.toContain('Ana');
    for (const table of ['share_grants', 'share_hidden_exercises', 'connections']) {
      expect(await app.sql.unsafe(`SELECT 1 FROM ${table}`)).toHaveLength(0);
    }
    const log = sharingLogResponseSchema.parse((await a.get('/me/sharing-log')).body);
    expect(log.map((e) => e.event)).toContain('grant_added');
    expect(log.every((e) => e.counterpart === null)).toBe(true);
  });

  it('reactivar una cuenta desactivada no revive la conexion ni los permisos', async () => {
    expect((await a.post(`/admin/users/${bId}/deactivate`)).status).toBe(204);
    expect((await a.post(`/admin/users/${bId}/reactivate`)).status).toBe(204);
    expect((await a.get('/connections')).body.connections).toEqual([]);
    expect((await a.get(`/compare/${connectionId}/consistency`)).status).toBe(404);
    expect((await b.get('/me')).status).toBe(401); // desactivar cerro su sesion
    expect((await b.login('ana')).status).toBe(200);
    const again = await connect(a, b, 'ana');
    expect((await a.get(`/compare/${again}/consistency`)).body.peerShared).toBe(false);
  });
});

describe('registro de consentimiento (CA-59)', () => {
  it('lleva la fecha de consentimiento y la de revocacion, en orden', async () => {
    expect((await b.delete(`/connections/${connectionId}`)).status).toBe(204);
    const log = sharingLogResponseSchema.parse((await b.get('/me/sharing-log')).body);
    const at = (event: string) => Date.parse(log.find((e) => e.event === event)?.at ?? '');
    expect(at('grant_added')).not.toBeNaN();
    expect(at('connection_revoked')).toBeGreaterThanOrEqual(at('grant_added'));
    expect(JSON.stringify(log)).not.toMatch(/133\.5|nota privada/);
  });
});

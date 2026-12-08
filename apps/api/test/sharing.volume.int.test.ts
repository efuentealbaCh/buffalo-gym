/** Tope de acumulacion del registro de consentimiento `share_events` (S-03). */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Client, freshDb, memberClient, ownerClient, startApp, startPostgres, stopPostgres, type PgHarness, type TestApp } from './auth.helpers.ts';
import { connect, NOW, RATE_OFF, share, userIdOf } from './sharing.helpers.ts';

let pg: PgHarness;
let app: TestApp;
let a: Client;
let b: Client;
let aId: string;

beforeAll(async () => {
  pg = await startPostgres();
}, 120_000);
afterAll(() => stopPostgres(pg));
afterEach(() => app.close());

beforeEach(async () => {
  app = await startApp(await freshDb(pg), {
    rateLimit: RATE_OFF,
    volume: { workouts: 20_000, exercisesPerWorkout: 100, setsPerExercise: 100, shareEvents: 3 },
  });
  app.clock.now = NOW;
  a = await ownerClient(app);
  b = await memberClient(app, a, 'ana', 'Ana');
  await memberClient(app, a, 'carla', 'Carla');
  aId = await userIdOf(a);
});

const eventsOf = async (userId: string) => (await app.sql`SELECT 1 FROM share_events WHERE user_id = ${userId}`).length;

describe('tope de share_events por persona (S-03)', () => {
  it('con el tope alcanzado no se puede pedir otra conexion ni conceder mas, y no se escribe nada', async () => {
    const id = await connect(a, b, 'ana'); // dueno: solicitud + aceptacion = 2 eventos
    await share(a, id, { records: true }); // 3 eventos: tope
    expect(await eventsOf(aId)).toBe(3);

    const request = await a.post('/connections', { username: 'carla' });
    expect(request.status).toBe(429);
    expect(request.body.error.code).toBe('RATE_LIMITED');
    expect(await app.sql`SELECT 1 FROM connections`).toHaveLength(1);

    const more = await a.request('PUT', `/connections/${id}/sharing`, { body: { records: true, consistency: true, hiddenExerciseIds: [] } });
    expect(more.status).toBe(429);
    expect(await eventsOf(aId)).toBe(3);
  });

  it('con el tope alcanzado siempre se puede dejar de compartir, ocultar y revocar', async () => {
    const id = await connect(a, b, 'ana');
    await share(a, id, { records: true });
    const removed = await a.request('PUT', `/connections/${id}/sharing`, { body: { records: false, consistency: false, hiddenExerciseIds: [] } });
    expect(removed.status).toBe(200);
    expect((await a.delete(`/connections/${id}`)).status).toBe(204);
  });

  it('el tope es por persona: quien no lo alcanzo sigue pudiendo pedir conexiones', async () => {
    const id = await connect(a, b, 'ana');
    await share(a, id, { records: true });
    expect((await b.post('/connections', { username: 'carla' })).status).toBe(201);
  });
});

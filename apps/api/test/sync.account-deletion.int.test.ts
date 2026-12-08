/** Carreras entre `POST /sync/push` y terminar la cuenta de quien empuja (orden de candados: admin/connections.ts). */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { lockUserSync } from '../src/modules/sync/push.ts';
import { freshDb, memberClient, ownerClient, PASSWORD, startApp, startPostgres, stopPostgres, type Client, type PgHarness, type TestApp } from './auth.helpers.ts';
import { NOW, RATE_OFF, userIdOf } from './sharing.helpers.ts';
import { at, customExerciseData, push, pushOk, upsert, uuid, workoutData } from './sync.helpers.ts';

let pg: PgHarness;
let app: TestApp;
let owner: Client;
let member: Client;
let memberId: string;
let workoutId: string;

beforeAll(async () => {
  pg = await startPostgres();
}, 120_000);
afterAll(() => stopPostgres(pg));
afterEach(() => app.close());

beforeEach(async () => {
  app = await startApp(await freshDb(pg), { rateLimit: RATE_OFF });
  app.clock.now = NOW;
  owner = await ownerClient(app);
  member = await memberClient(app, owner, 'ana', 'Ana');
  memberId = await userIdOf(member);
  workoutId = uuid();
  await pushOk(member, [upsert('workout', workoutId, workoutData(workoutId))]);
});

/** Retiene desde fuera la fila del entrenamiento: quien la necesite hace cola en orden de llegada. */
async function holdWorkout() {
  let release!: () => void;
  const gate = new Promise<void>((r) => (release = r));
  let locked!: () => void;
  const hasLock = new Promise<void>((r) => (locked = r));
  const tx = app.sql.begin(async (t) => {
    await t`SELECT id FROM workouts WHERE id = ${workoutId} FOR UPDATE`;
    locked();
    await gate;
  });
  await hasLock;
  return { release: async () => { release(); await tx; } };
}

async function waitForBlockedQueries(n: number): Promise<void> {
  const deadline = Date.now() + 5_000;
  while (Date.now() < deadline) {
    const [row] = await app.sql<{ n: number }[]>`SELECT count(*)::int AS n FROM pg_stat_activity WHERE wait_event_type = 'Lock' AND datname = current_database()`;
    if ((row?.n ?? 0) >= n) return;
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error(`no quedaron ${n} peticiones esperando un candado`);
}

/** Retiene el candado de sincronizacion: un push ya autenticado espera antes de leer su cuenta. */
async function holdUserSync() {
  let release!: () => void;
  const gate = new Promise<void>((r) => (release = r));
  let locked!: () => void;
  const hasLock = new Promise<void>((r) => (locked = r));
  const tx = app.sql.begin(async (t) => {
    await lockUserSync(t, memberId);
    locked();
    await gate;
  });
  await hasLock;
  return { release: async () => { release(); await tx; } };
}

const editWorkout = () => upsert('workout', workoutId, workoutData(workoutId, { notes: 'editado' }), at(3600));

describe('push concurrente con terminar la cuenta', () => {
  it('DELETE /me con un push en curso no da deadlock: el push termina y despues se borra todo', async () => {
    const hold = await holdWorkout();
    const pushing = push(member, [editWorkout()]);
    await waitForBlockedQueries(1);
    const deleting = member.delete('/me', { password: PASSWORD });
    await waitForBlockedQueries(2);
    await hold.release();
    expect([(await pushing).status, (await deleting).status]).toEqual([200, 204]);
    expect(await app.sql`SELECT 1 FROM users WHERE id = ${memberId}`).toHaveLength(0);
    expect(await app.sql`SELECT 1 FROM workouts WHERE user_id = ${memberId}`).toHaveLength(0);
  });

  it('un push que llega mientras la cuenta se borra responde 401, no 500', async () => {
    const hold = await holdWorkout();
    const deleting = member.delete('/me', { password: PASSWORD });
    await waitForBlockedQueries(1);
    const id = uuid();
    const pushing = push(member, [upsert('customExercise', id, customExerciseData(id))]);
    await waitForBlockedQueries(2);
    await hold.release();
    expect((await deleting).status).toBe(204);
    const res = await pushing;
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('si la cuenta se desactiva antes de que el push la lea, responde 401 y no escribe', async () => {
    const hold = await holdUserSync();
    const id = uuid();
    const pushing = push(member, [upsert('customExercise', id, customExerciseData(id))]);
    await waitForBlockedQueries(1);
    expect((await owner.post(`/admin/users/${memberId}/deactivate`)).status).toBe(204);
    await hold.release();
    const res = await pushing;
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
    expect(await app.sql`SELECT 1 FROM custom_exercises WHERE id = ${id}`).toHaveLength(0);
  });

  it('el dueno desactiva y borra la cuenta con un push en curso: sin deadlock', async () => {
    const hold = await holdWorkout();
    const pushing = push(member, [editWorkout()]);
    await waitForBlockedQueries(1);
    const removing = (async () => {
      const deactivated = await owner.post(`/admin/users/${memberId}/deactivate`);
      const deleted = await owner.delete(`/admin/users/${memberId}`, { password: PASSWORD });
      return [deactivated.status, deleted.status];
    })();
    await waitForBlockedQueries(2);
    await hold.release();
    expect((await pushing).status).toBe(200);
    expect(await removing).toEqual([204, 204]);
    expect(await app.sql`SELECT 1 FROM users WHERE id = ${memberId}`).toHaveLength(0);
  });
});

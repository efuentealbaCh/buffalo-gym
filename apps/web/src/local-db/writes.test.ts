import 'fake-indexeddb/auto';
import type { RoutineData, WorkoutData, WorkoutExerciseData, WorkoutSetData } from '@app/shared';
import { beforeEach, describe, expect, it } from 'vitest';
import { ackOutbox, countPending, listOutbox } from './outbox.ts';
import { UserDb } from './user-db.ts';
import { type WriteDeps, applyWrites } from './writes.ts';

const USER = '0b0f3a3e-5f4b-4a7e-9d51-1f3c2b7c9a10';
const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
let db: UserDb;
let counter: number;
let deps: WriteDeps;

beforeEach(() => {
  db = new UserDb(`test-${Math.random()}`);
  counter = 1000;
  deps = { now: () => new Date('2026-12-06T12:00:00.000Z'), uuid: () => uid(counter++) };
});

const routine = (over: Partial<RoutineData> = {}): RoutineData => ({
  id: uid(1),
  name: 'Empuje A',
  notes: null,
  position: 0,
  items: [{ exerciseId: uid(50), exerciseSource: 'catalog', target: { sets: 3, reps: 8 }, restS: 90 }],
  ...over,
});

describe('applyWrites', () => {
  it('guarda la fila y encola la mutación idempotente en la misma transacción', async () => {
    await applyWrites(db, deps, [{ entity: 'routine', op: 'upsert', data: routine() }]);
    expect(await db.routines.get(uid(1))).toEqual(routine());
    const outbox = await listOutbox(db);
    expect(outbox).toHaveLength(1);
    expect(outbox[0]).toMatchObject({
      mutationId: uid(1000),
      entity: 'routine',
      op: 'upsert',
      id: uid(1),
      clientUpdatedAt: '2026-12-06T12:00:00.000Z',
      data: routine(),
    });
  });

  it('rechaza datos inválidos sin escribir nada (ni fila ni mutación)', async () => {
    await expect(applyWrites(db, deps, [{ entity: 'routine', op: 'upsert', data: routine({ name: '' }) }])).rejects.toThrow();
    expect(await db.routines.count()).toBe(0);
    expect(await countPending(db)).toBe(0);
  });

  it('un lote es atómico: si una escritura falla no queda ninguna', async () => {
    await expect(
      applyWrites(db, deps, [
        { entity: 'routine', op: 'upsert', data: routine() },
        { entity: 'routine', op: 'upsert', data: routine({ id: uid(2), name: '' }) },
      ]),
    ).rejects.toThrow();
    expect(await db.routines.count()).toBe(0);
    expect(await countPending(db)).toBe(0);
  });

  it('userSettings usa el userId como id y no lo repite en data', async () => {
    await applyWrites(db, deps, [
      { entity: 'userSettings', op: 'upsert', id: USER, data: { weightUnit: 'lb', theme: 'dark', equipment: [], myGymEnabled: false } },
    ]);
    expect((await db.userSettings.get(USER))?.weightUnit).toBe('lb');
    const [mutation] = await listOutbox(db);
    expect(mutation).toMatchObject({ entity: 'userSettings', id: USER, data: { weightUnit: 'lb', theme: 'dark', equipment: [], myGymEnabled: false } });
    expect(mutation?.data).not.toHaveProperty('userId');
  });

  it('nunca envía delete de exercisePref ni de userSettings', async () => {
    await expect(applyWrites(db, deps, [{ entity: 'exercisePref', op: 'delete', id: uid(50) }])).rejects.toThrow();
    await expect(applyWrites(db, deps, [{ entity: 'userSettings', op: 'delete', id: USER }])).rejects.toThrow();
    expect(await countPending(db)).toBe(0);
  });

  it('borrar una sesión pone lápida a sus ejercicios y series en la misma transacción', async () => {
    const workout: WorkoutData = { id: uid(10), routineId: null, routineName: null, startedAt: '2026-12-06T10:00:00.000Z', endedAt: null, status: 'active', notes: null };
    const we: WorkoutExerciseData = { id: uid(11), workoutId: uid(10), position: 0, exerciseId: uid(50), exerciseSource: 'catalog', exerciseName: 'Press banca', trackingType: 'weight_reps', restS: null, target: null };
    const set: WorkoutSetData = { id: uid(12), workoutExerciseId: uid(11), position: 0, isWarmup: false, weight: null, reps: null, durationS: null, distanceM: null, doneAt: null };
    await applyWrites(db, deps, [
      { entity: 'workout', op: 'upsert', data: workout },
      { entity: 'workoutExercise', op: 'upsert', data: we },
      { entity: 'workoutSet', op: 'upsert', data: set },
    ]);
    await ackOutbox(db, (await listOutbox(db)).map((m) => m.mutationId));
    await applyWrites(db, deps, [{ entity: 'workout', op: 'delete', id: uid(10) }]);
    expect(await db.workouts.count()).toBe(0);
    expect(await db.workoutExercises.count()).toBe(0);
    expect(await db.workoutSets.count()).toBe(0);
    const deletes = await listOutbox(db);
    expect(deletes.map((m) => [m.entity, m.op, m.id])).toEqual([
      ['workout', 'delete', uid(10)],
      ['workoutExercise', 'delete', uid(11)],
      ['workoutSet', 'delete', uid(12)],
    ]);
  });
});

describe('outbox', () => {
  it('lista en orden de escritura, cuenta pendientes y quita lo confirmado', async () => {
    await applyWrites(db, deps, [{ entity: 'routine', op: 'upsert', data: routine() }]);
    await applyWrites(db, deps, [{ entity: 'routine', op: 'upsert', data: routine({ id: uid(2), name: 'Tirón' }) }]);
    expect((await listOutbox(db)).map((m) => m.id)).toEqual([uid(1), uid(2)]);
    expect(await countPending(db)).toBe(2);
    await ackOutbox(db, [uid(1000)]);
    expect((await listOutbox(db)).map((m) => m.id)).toEqual([uid(2)]);
  });
});

import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { listOutbox } from '../../local-db/outbox.ts';
import { UserDb } from '../../local-db/user-db.ts';
import type { WriteDeps } from '../../local-db/writes.ts';
import { deleteSession, exerciseRecords, formatRecord, listFinishedSessions } from './history.ts';

const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const PRESS = uid(500);
const SENTADILLA = uid(501);
let db: UserDb;
let deps: WriteDeps;

beforeEach(() => {
  db = new UserDb(`h-${Math.random()}`);
  let n = 1;
  deps = { now: () => new Date('2026-12-07T12:00:00.000Z'), uuid: () => uid(9000 + n++) };
});

async function session(opts: { id: number; start: string; end: string | null; status?: 'finished' | 'active'; name?: string | null; exercises: { exerciseId: string; name: string; type?: 'weight_reps' | 'reps' | 'time'; sets: { w?: { amount: number; unit: 'kg' | 'lb' }; reps?: number; durationS?: number; done?: boolean; warm?: boolean }[] }[] }) {
  await db.workouts.put({ id: uid(opts.id), routineId: null, routineName: opts.name ?? null, startedAt: opts.start, endedAt: opts.end, status: opts.status ?? 'finished', notes: null });
  let k = 0;
  for (const [i, ex] of opts.exercises.entries()) {
    const weId = uid(opts.id * 100 + i + 1);
    await db.workoutExercises.put({ id: weId, workoutId: uid(opts.id), position: i, exerciseId: ex.exerciseId, exerciseSource: 'catalog', exerciseName: ex.name, trackingType: ex.type ?? 'weight_reps', restS: null, target: null });
    for (const [j, s] of ex.sets.entries()) {
      await db.workoutSets.put({ id: uid(opts.id * 10_000 + ++k), workoutExerciseId: weId, position: j, isWarmup: s.warm ?? false, weight: s.w ?? null, reps: s.reps ?? null, durationS: s.durationS ?? null, distanceM: null, doneAt: s.done === false ? null : opts.end ?? opts.start });
    }
  }
}

describe('historial de sesiones (HU-11)', () => {
  it('lista solo las terminadas, de la más nueva a la más vieja, con duración, ejercicios, series y volumen', async () => {
    await session({ id: 1, start: '2026-12-01T10:00:00.000Z', end: '2026-12-01T11:00:00.000Z', name: 'Pecho', exercises: [{ exerciseId: PRESS, name: 'Press', sets: [{ w: { amount: 100, unit: 'kg' }, reps: 5 }, { w: { amount: 100, unit: 'kg' }, reps: 5 }, { w: { amount: 60, unit: 'kg' }, reps: 8, warm: true }, { w: { amount: 100, unit: 'kg' }, reps: 5, done: false }] }] });
    await session({ id: 2, start: '2026-12-05T10:00:00.000Z', end: '2026-12-05T10:45:00.000Z', exercises: [{ exerciseId: SENTADILLA, name: 'Sentadilla', sets: [{ w: { amount: 135, unit: 'lb' }, reps: 5 }] }] });
    await session({ id: 3, start: '2026-12-07T10:00:00.000Z', end: null, status: 'active', exercises: [] });
    const list = await listFinishedSessions(db);
    expect(list.map((s) => s.id)).toEqual([uid(2), uid(1)]);
    expect(list[1]).toMatchObject({ title: 'Pecho', minutes: 60, exercises: 1, sets: 2 });
    // 2 series de 100 kg × 5; el calentamiento y la serie sin hacer no suman.
    expect(list[1]?.volumeNano).toBe(2 * 5 * 100 * 1_000_000_000);
    expect(list[0]).toMatchObject({ title: null, minutes: 45, sets: 1 });
    expect(list[0]?.volumeNano).toBe(5 * Math.round(1350 * 45_359_237));
  });

  it('sin sesiones terminadas la lista queda vacía', async () => {
    expect(await listFinishedSessions(db)).toEqual([]);
  });
});

describe('récords por ejercicio (CA-34, CA-35, CA-63)', () => {
  it('toma el mejor peso con sus repeticiones y deja fuera calentamientos y series sin hacer', async () => {
    await session({ id: 1, start: '2026-12-01T10:00:00.000Z', end: '2026-12-01T11:00:00.000Z', exercises: [{ exerciseId: PRESS, name: 'Press', sets: [{ w: { amount: 80, unit: 'kg' }, reps: 8 }, { w: { amount: 100, unit: 'kg' }, reps: 5 }, { w: { amount: 140, unit: 'kg' }, reps: 1, warm: true }, { w: { amount: 150, unit: 'kg' }, reps: 1, done: false }] }] });
    const [press] = await exerciseRecords(db);
    expect(press).toMatchObject({ exerciseId: PRESS, name: 'Press', records: { bestWeight: { weight: { amount: 100, unit: 'kg' }, reps: 5 } } });
  });

  it('combina varias sesiones y ordena por el ejercicio más reciente', async () => {
    await session({ id: 1, start: '2026-12-01T10:00:00.000Z', end: '2026-12-01T11:00:00.000Z', exercises: [{ exerciseId: PRESS, name: 'Press', sets: [{ w: { amount: 100, unit: 'kg' }, reps: 5 }] }] });
    await session({ id: 2, start: '2026-12-05T10:00:00.000Z', end: '2026-12-05T11:00:00.000Z', exercises: [{ exerciseId: PRESS, name: 'Press', sets: [{ w: { amount: 105, unit: 'kg' }, reps: 3 }] }, { exerciseId: SENTADILLA, name: 'Sentadilla', sets: [{ w: { amount: 120, unit: 'kg' }, reps: 5 }] }] });
    const records = await exerciseRecords(db);
    expect(records.map((r) => r.exerciseId).sort()).toEqual([PRESS, SENTADILLA].sort());
    expect(records.find((r) => r.exerciseId === PRESS)?.records.bestWeight?.weight.amount).toBe(105);
    expect((records[0]?.lastDoneAt ?? '') >= (records[1]?.lastDoneAt ?? '')).toBe(true);
  });

  it('un peso en lb que supera a un kg gana por el valor real, no por el número (CA-63)', async () => {
    await session({ id: 1, start: '2026-12-01T10:00:00.000Z', end: '2026-12-01T11:00:00.000Z', exercises: [{ exerciseId: PRESS, name: 'Press', sets: [{ w: { amount: 100, unit: 'kg' }, reps: 5 }, { w: { amount: 220, unit: 'lb' }, reps: 5 }] }] });
    const [press] = await exerciseRecords(db);
    expect(press?.records.bestWeight?.weight).toEqual({ amount: 100, unit: 'kg' });
  });

  it('ejercicios sin series hechas no aparecen', async () => {
    await session({ id: 1, start: '2026-12-01T10:00:00.000Z', end: '2026-12-01T11:00:00.000Z', exercises: [{ exerciseId: PRESS, name: 'Press', sets: [{ w: { amount: 100, unit: 'kg' }, reps: 5, done: false }] }] });
    expect(await exerciseRecords(db)).toEqual([]);
  });

  it('ejercicios por repeticiones o por tiempo tienen su propio récord', async () => {
    await session({ id: 1, start: '2026-12-01T10:00:00.000Z', end: '2026-12-01T11:00:00.000Z', exercises: [{ exerciseId: uid(600), name: 'Dominadas', type: 'reps', sets: [{ reps: 8 }, { reps: 10 }] }, { exerciseId: uid(601), name: 'Plancha', type: 'time', sets: [{ durationS: 60 }, { durationS: 90 }] }] });
    const byName = Object.fromEntries((await exerciseRecords(db)).map((r) => [r.name, r.records]));
    expect(byName.Dominadas).toEqual({ bestReps: 10 });
    expect(byName.Plancha).toEqual({ bestDurationS: 90 });
  });
});

describe('texto de un récord', () => {
  it('muestra el peso en la unidad del usuario sin tocar lo guardado', () => {
    expect(formatRecord('weight_reps', { bestWeight: { weight: { amount: 100, unit: 'kg' }, reps: 5 } }, 'kg')).toBe('100 kg × 5');
    expect(formatRecord('weight_reps', { bestWeight: { weight: { amount: 100, unit: 'kg' }, reps: 5 } }, 'lb')).toBe('220,5 lb × 5');
    expect(formatRecord('reps', { bestReps: 10 }, 'kg')).toBe('10 repeticiones');
    expect(formatRecord('time', { bestDurationS: 90 }, 'kg')).toBe('90 s');
  });
});

describe('borrar una sesión del historial', () => {
  it('pone lápida a la sesión, sus ejercicios y sus series en una sola transacción', async () => {
    await session({ id: 1, start: '2026-12-01T10:00:00.000Z', end: '2026-12-01T11:00:00.000Z', exercises: [{ exerciseId: PRESS, name: 'Press', sets: [{ w: { amount: 100, unit: 'kg' }, reps: 5 }] }] });
    await deleteSession(db, deps, uid(1));
    expect(await db.workouts.count()).toBe(0);
    expect(await db.workoutExercises.count()).toBe(0);
    expect(await db.workoutSets.count()).toBe(0);
    expect((await listOutbox(db)).map((m) => `${m.entity}:${m.op}`).sort()).toEqual(['workout:delete', 'workoutExercise:delete', 'workoutSet:delete']);
  });
});

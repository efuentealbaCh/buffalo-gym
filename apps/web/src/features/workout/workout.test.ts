import 'fake-indexeddb/auto';
import type { RoutineData, WorkoutSetData } from '@app/shared';
import { toNanoKg } from '@app/shared';
import { beforeEach, describe, expect, it } from 'vitest';
import { countPending } from '../../local-db/outbox.ts';
import { UserDb } from '../../local-db/user-db.ts';
import { type WriteDeps, applyWrites } from '../../local-db/writes.ts';
import {
  type ExerciseRef,
  addExercise,
  addSet,
  discardWorkout,
  finishWorkout,
  loadWorkout,
  recordsInWorkout,
  removeExercise,
  remainingSeconds,
  setDone,
  startWorkout,
  MissingExercisesError,
  swapExercise,
  updateSet,
} from './workout.ts';
import { exerciseHistory } from './history.ts';

const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const BENCH: ExerciseRef = { id: uid(50), source: 'catalog', name: 'Press de banca', trackingType: 'weight_reps' };
const PLANK: ExerciseRef = { id: uid(51), source: 'catalog', name: 'Plancha', trackingType: 'time' };
const REFS = new Map([BENCH, PLANK].map((r) => [r.id, r]));
const resolve = (id: string) => REFS.get(id);

let db: UserDb;
let deps: WriteDeps;
let counter: number;
let clock: number;

beforeEach(() => {
  db = new UserDb(`w-${Math.random()}`);
  counter = 5000;
  clock = Date.parse('2026-12-06T10:00:00.000Z');
  deps = { now: () => new Date(clock), uuid: () => uid(counter++) };
});

const routine: RoutineData = {
  id: uid(1),
  name: 'Empuje A',
  notes: null,
  position: 0,
  items: [
    { exerciseId: BENCH.id, exerciseSource: 'catalog', target: { sets: 3, reps: 8, weight: { amount: 60, unit: 'kg' } }, restS: 90 },
    { exerciseId: PLANK.id, exerciseSource: 'catalog', target: { sets: 2, durationS: 45 }, restS: null },
  ],
};

async function finishedBench(sets: Partial<WorkoutSetData>[], startedAt = '2026-12-01T10:00:00.000Z') {
  const id = deps.uuid();
  const weId = deps.uuid();
  await applyWrites(db, deps, [
    { entity: 'workout', op: 'upsert', data: { id, routineId: null, routineName: null, startedAt, endedAt: startedAt, status: 'finished', notes: null } },
    { entity: 'workoutExercise', op: 'upsert', data: { id: weId, workoutId: id, position: 0, exerciseId: BENCH.id, exerciseSource: 'catalog', exerciseName: BENCH.name, trackingType: 'weight_reps', restS: null, target: null } },
    ...sets.map((s, i) => ({
      entity: 'workoutSet' as const,
      op: 'upsert' as const,
      data: { id: deps.uuid(), workoutExerciseId: weId, position: i, isWarmup: false, weight: null, reps: null, durationS: null, distanceM: null, doneAt: startedAt, ...s },
    })),
  ]);
  return id;
}

describe('startWorkout (CA-18, CA-21, CA-22)', () => {
  it('desde una rutina copia nombres y prellena las series con el objetivo', async () => {
    const id = await startWorkout(db, deps, { routine, resolve });
    const detail = await loadWorkout(db, id);
    expect(detail?.workout).toMatchObject({ status: 'active', routineId: uid(1), routineName: 'Empuje A', startedAt: '2026-12-06T10:00:00.000Z', endedAt: null });
    expect(detail?.exercises.map((e) => [e.exercise.exerciseName, e.exercise.restS, e.sets.length])).toEqual([
      ['Press de banca', 90, 3],
      ['Plancha', null, 2],
    ]);
    expect(detail?.exercises[0]?.sets[0]).toMatchObject({ weight: { amount: 60, unit: 'kg' }, reps: 8, doneAt: null, isWarmup: false });
    expect(detail?.exercises[1]?.sets[0]).toMatchObject({ durationS: 45, weight: null });
    expect(await countPending(db)).toBe(1 + 2 + 5);
  });

  it('prellena con la última vez, con el peso tal como se ingresó (CA-18, CA-64)', async () => {
    await finishedBench([
      { weight: { amount: 62.5, unit: 'kg' }, reps: 8 },
      { weight: { amount: 62.5, unit: 'kg' }, reps: 7 },
      { weight: { amount: 65, unit: 'kg' }, reps: 5 },
    ]);
    const id = await startWorkout(db, deps, { routine, resolve });
    const sets = (await loadWorkout(db, id))?.exercises[0]?.sets ?? [];
    expect(sets.map((s) => [s.weight, s.reps])).toEqual([
      [{ amount: 62.5, unit: 'kg' }, 8],
      [{ amount: 62.5, unit: 'kg' }, 7],
      [{ amount: 65, unit: 'kg' }, 5],
    ]);
  });

  it('dos inicios a la vez (doble toque) crean una sola sesión activa (M2)', async () => {
    const [a, b] = await Promise.all([startWorkout(db, deps, { routine, resolve }), startWorkout(db, deps, { routine, resolve })]);
    expect(a).toBe(b);
    expect(await db.workouts.where('status').equals('active').count()).toBe(1);
    expect(await db.workoutExercises.count()).toBe(routine.items.length);
  });

  it('el entreno libre empieza sin ejercicios', async () => {
    const id = await startWorkout(db, deps, { routine: null, resolve });
    const detail = await loadWorkout(db, id);
    expect(detail?.workout).toMatchObject({ routineId: null, routineName: null });
    expect(detail?.exercises).toEqual([]);
  });

  it('no abre una segunda sesión: devuelve la que sigue activa', async () => {
    const first = await startWorkout(db, deps, { routine: null, resolve });
    const second = await startWorkout(db, deps, { routine, resolve });
    expect(second).toBe(first);
    expect(await db.workouts.count()).toBe(1);
  });

  it('si falta algún ejercicio (catálogo sin descargar) no crea nada: ni sesión ni mutaciones', async () => {
    const only = (x: string) => (x === BENCH.id ? BENCH : undefined);
    await expect(startWorkout(db, deps, { routine, resolve: only })).rejects.toBeInstanceOf(MissingExercisesError);
    expect(await db.workouts.count()).toBe(0);
    expect(await db.outbox.count()).toBe(0);
  });

});

describe('registro de series (CA-19, CA-20, CA-64)', () => {
  it('marcar hecha con un toque guarda doneAt y no toca el peso prellenado (sin deriva por unidad)', async () => {
    await finishedBench([{ weight: { amount: 60, unit: 'kg' }, reps: 8 }]);
    const id = await startWorkout(db, deps, { routine, resolve });
    const set = (await loadWorkout(db, id))?.exercises[0]?.sets[0];
    if (!set) throw new Error('sin serie');
    clock += 60_000;
    await setDone(db, deps, set, true);
    const saved = await db.workoutSets.get(set.id);
    expect(saved?.doneAt).toBe('2026-12-06T10:01:00.000Z');
    expect(saved?.weight).toEqual({ amount: 60, unit: 'kg' });
    expect(toNanoKg(saved?.weight ?? { amount: 0, unit: 'kg' })).toBe(60_000_000_000);
  });

  it('desmarcar limpia doneAt', async () => {
    const id = await startWorkout(db, deps, { routine, resolve });
    const set = (await loadWorkout(db, id))?.exercises[0]?.sets[0];
    if (!set) throw new Error('sin serie');
    await setDone(db, deps, set, true);
    await setDone(db, deps, { ...set, doneAt: 'x' }, false);
    expect((await db.workoutSets.get(set.id))?.doneAt).toBeNull();
  });

  it('edita peso en lb, repeticiones y calentamiento', async () => {
    const id = await startWorkout(db, deps, { routine, resolve });
    const set = (await loadWorkout(db, id))?.exercises[0]?.sets[0];
    if (!set) throw new Error('sin serie');
    await updateSet(db, deps, set, { weight: { amount: 135, unit: 'lb' }, reps: 5, isWarmup: true });
    expect(await db.workoutSets.get(set.id)).toMatchObject({ weight: { amount: 135, unit: 'lb' }, reps: 5, isWarmup: true });
  });

  it('rechaza un peso inválido y no cambia nada', async () => {
    const id = await startWorkout(db, deps, { routine, resolve });
    const set = (await loadWorkout(db, id))?.exercises[0]?.sets[0];
    if (!set) throw new Error('sin serie');
    await expect(updateSet(db, deps, set, { weight: { amount: -5, unit: 'kg' } })).rejects.toThrow();
    await expect(updateSet(db, deps, set, { weight: { amount: 1001, unit: 'kg' } })).rejects.toThrow();
    expect((await db.workoutSets.get(set.id))?.weight).toEqual({ amount: 60, unit: 'kg' });
  });

  it('agregar serie copia la anterior, sin marcarla hecha', async () => {
    const id = await startWorkout(db, deps, { routine, resolve });
    const we = (await loadWorkout(db, id))?.exercises[0]?.exercise;
    if (!we) throw new Error('sin ejercicio');
    await addSet(db, deps, we.id);
    const sets = (await loadWorkout(db, id))?.exercises[0]?.sets ?? [];
    expect(sets).toHaveLength(4);
    expect(sets[3]).toMatchObject({ position: 3, weight: { amount: 60, unit: 'kg' }, reps: 8, doneAt: null });
  });
});

describe('ejercicios de la sesión (CA-21)', () => {
  it('agrega, cambia y quita sin tocar la rutina', async () => {
    const id = await startWorkout(db, deps, { routine: null, resolve });
    await addExercise(db, deps, id, BENCH);
    await addExercise(db, deps, id, PLANK);
    let detail = await loadWorkout(db, id);
    expect(detail?.exercises.map((e) => e.exercise.exerciseName)).toEqual(['Press de banca', 'Plancha']);
    expect(detail?.exercises[0]?.exercise.restS).toBe(90);
    const first = detail?.exercises[0]?.exercise.id;
    if (!first) throw new Error('sin ejercicio');
    await swapExercise(db, deps, first, PLANK);
    detail = await loadWorkout(db, id);
    expect(detail?.exercises.map((e) => [e.exercise.exerciseName, e.exercise.position])).toEqual([['Plancha', 0], ['Plancha', 1]]);
    await removeExercise(db, deps, first);
    detail = await loadWorkout(db, id);
    expect(detail?.exercises).toHaveLength(1);
    expect(detail?.exercises[0]?.exercise.position).toBe(0);
  });
});

describe('terminar y descartar (CA-23)', () => {
  it('terminar pasa a finished con fin y notas', async () => {
    const id = await startWorkout(db, deps, { routine, resolve });
    clock += 45 * 60_000;
    await finishWorkout(db, deps, id, 'buen día');
    expect(await db.workouts.get(id)).toMatchObject({ status: 'finished', endedAt: '2026-12-06T10:45:00.000Z', notes: 'buen día' });
  });

  it('descartar borra la sesión y todo lo suyo', async () => {
    const id = await startWorkout(db, deps, { routine, resolve });
    await discardWorkout(db, deps, id);
    expect(await db.workouts.count()).toBe(0);
    expect(await db.workoutExercises.count()).toBe(0);
    expect(await db.workoutSets.count()).toBe(0);
  });
});

describe('récords (CA-35)', () => {
  it('señala la serie que supera el historial y no cuenta calentamientos', async () => {
    await finishedBench([{ weight: { amount: 60, unit: 'kg' }, reps: 8 }]);
    const id = await startWorkout(db, deps, { routine: null, resolve });
    await addExercise(db, deps, id, BENCH);
    const detail = await loadWorkout(db, id);
    const sets = detail?.exercises[0]?.sets ?? [];
    const first = sets[0];
    if (!first) throw new Error('sin serie');
    await updateSet(db, deps, first, { weight: { amount: 62.5, unit: 'kg' }, reps: 5 });
    await setDone(db, deps, { ...first, weight: { amount: 62.5, unit: 'kg' }, reps: 5 }, true);
    const after = await loadWorkout(db, id);
    const records = await recordsInWorkout(db, after);
    expect(records.get(first.id)).toBe('weight');
  });
});

describe('remainingSeconds (CA-25)', () => {
  it('calcula desde la hora de término, hacia arriba, sin bajar de 0', () => {
    expect(remainingSeconds(10_000, 1_000)).toBe(9);
    expect(remainingSeconds(10_000, 9_001)).toBe(1);
    expect(remainingSeconds(10_000, 12_000)).toBe(0);
  });
});

describe('exerciseHistory (CA-34)', () => {
  it('lista las series hechas por sesión terminada, la más nueva primero, sin sesiones activas', async () => {
    await finishedBench([{ weight: { amount: 60, unit: 'kg' }, reps: 8 }], '2026-12-01T10:00:00.000Z');
    await finishedBench([{ weight: { amount: 65, unit: 'kg' }, reps: 5 }, { weight: { amount: 20, unit: 'kg' }, reps: 5, doneAt: null }], '2026-12-04T10:00:00.000Z');
    await startWorkout(db, deps, { routine, resolve });
    const sessions = await exerciseHistory(db, BENCH.id);
    expect(sessions.map((s) => [s.startedAt, s.sets.length])).toEqual([
      ['2026-12-04T10:00:00.000Z', 1],
      ['2026-12-01T10:00:00.000Z', 1],
    ]);
  });
});

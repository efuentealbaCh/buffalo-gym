/**
 * Sesión de entrenamiento local (CA-18 a CA-25, CA-35, CA-64). Todo se escribe en IndexedDB con su outbox;
 * nada espera a la red. El peso se guarda tal como se ingresó: prellenar o marcar hecha no lo convierte.
 */
import {
  type ExerciseTarget,
  type LastTime,
  type LastTimeEntry,
  type RecordKind,
  type RecordSetInput,
  type RoutineData,
  type TrackingType,
  type WorkoutData,
  type WorkoutExerciseData,
  type WorkoutSetData,
  detectRecord,
  findLastTime,
} from '@app/shared';
import type { UserDb } from '../../local-db/user-db.ts';
import { type WriteDeps, type WriteOp, applyWrites, withWriteTx } from '../../local-db/writes.ts';

/** Lo mínimo de un ejercicio para anotarlo en una sesión. */
export interface ExerciseRef {
  id: string;
  source: 'catalog' | 'custom';
  name: string;
  trackingType: TrackingType;
}

export interface WorkoutDetail {
  workout: WorkoutData;
  exercises: { exercise: WorkoutExerciseData; sets: WorkoutSetData[] }[];
}

/** Descanso por defecto de un ejercicio que se agrega en la sesión (sin rutina). */
export const DEFAULT_REST_S = 90;
const DEFAULT_ADHOC_SETS = 1;
const DEFAULT_ROUTINE_SETS = 3;
const REST_KEY = 'restEndsAt';

type SetValues = Pick<WorkoutSetData, 'weight' | 'reps' | 'durationS' | 'distanceM'>;
const EMPTY_VALUES: SetValues = { weight: null, reps: null, durationS: null, distanceM: null };

export async function loadWorkout(db: UserDb, workoutId: string): Promise<WorkoutDetail | null> {
  const workout = await db.workouts.get(workoutId);
  if (!workout) return null;
  const exercises = (await db.workoutExercises.where('workoutId').equals(workoutId).toArray()).sort((a, b) => a.position - b.position);
  const result: WorkoutDetail['exercises'] = [];
  for (const exercise of exercises) {
    const sets = (await db.workoutSets.where('workoutExerciseId').equals(exercise.id).toArray()).sort((a, b) => a.position - b.position);
    result.push({ exercise, sets });
  }
  return { workout, exercises: result };
}

/** Sesiones terminadas con sus ejercicios y series (para «la última vez»). */
export async function loadLastTimeEntries(db: UserDb, excludeWorkoutId?: string): Promise<LastTimeEntry[]> {
  const finished = (await db.workouts.where('status').equals('finished').toArray()).filter((w) => w.id !== excludeWorkoutId);
  const byId = new Map(finished.map((w) => [w.id, w]));
  const exercises = (await db.workoutExercises.where('workoutId').anyOf([...byId.keys()]).toArray());
  const sets = await db.workoutSets.where('workoutExerciseId').anyOf(exercises.map((e) => e.id)).toArray();
  const setsByExercise = new Map<string, WorkoutSetData[]>();
  for (const set of sets) setsByExercise.set(set.workoutExerciseId, [...(setsByExercise.get(set.workoutExerciseId) ?? []), set]);
  return exercises.flatMap((e) => {
    const workout = byId.get(e.workoutId);
    if (!workout) return [];
    return [
      {
        workoutId: workout.id,
        workoutStatus: workout.status,
        startedAt: workout.startedAt,
        exerciseId: e.exerciseId,
        sets: (setsByExercise.get(e.id) ?? []).map((s) => ({
          position: s.position,
          isWarmup: s.isWarmup,
          weight: s.weight,
          reps: s.reps,
          durationS: s.durationS,
          distanceM: s.distanceM,
          doneAt: s.doneAt,
        })),
      },
    ];
  });
}

/** Valores de cada serie: la última vez (sin calentamientos) y, si no hay, el objetivo. */
export function prefillValues(count: number, last: LastTime | null, target: ExerciseTarget | null | undefined): SetValues[] {
  const working = last?.sets.filter((s) => !s.isWarmup) ?? [];
  return Array.from({ length: count }, (_, i) => {
    const source = working[Math.min(i, working.length - 1)];
    if (source) return { weight: source.weight, reps: source.reps, durationS: source.durationS, distanceM: source.distanceM };
    if (!target) return { ...EMPTY_VALUES };
    return { weight: target.weight ?? null, reps: target.reps ?? null, durationS: target.durationS ?? null, distanceM: target.distanceM ?? null };
  });
}

function newSet(deps: WriteDeps, workoutExerciseId: string, position: number, values: SetValues, doneAt: string | null = null): WriteOp {
  return {
    entity: 'workoutSet',
    op: 'upsert',
    data: { id: deps.uuid(), workoutExerciseId, position, isWarmup: false, ...values, doneAt },
  };
}

function exerciseOps(
  deps: WriteDeps,
  workoutId: string,
  position: number,
  ref: ExerciseRef,
  restS: number | null,
  target: ExerciseTarget | null,
  last: LastTime | null,
  id = deps.uuid(),
): WriteOp[] {
  const fallback = target ? (target.sets ?? DEFAULT_ROUTINE_SETS) : DEFAULT_ADHOC_SETS;
  const lastCount = last?.sets.filter((s) => !s.isWarmup).length ?? 0;
  const count = target?.sets ?? (lastCount > 0 ? lastCount : fallback);
  return [
    {
      entity: 'workoutExercise',
      op: 'upsert',
      data: { id, workoutId, position, exerciseId: ref.id, exerciseSource: ref.source, exerciseName: ref.name, trackingType: ref.trackingType, restS, target },
    },
    ...prefillValues(count, last, target).map((values, i) => newSet(deps, id, i, values)),
  ];
}

export async function findActiveWorkout(db: UserDb): Promise<WorkoutData | undefined> {
  return (await db.workouts.where('status').equals('active').toArray())[0];
}

/** Algún ejercicio de la rutina aún no está en el dispositivo (catálogo o sincronización a medio descargar). */
export class MissingExercisesError extends Error {
  constructor() {
    super('Faltan ejercicios de la rutina en este dispositivo');
    this.name = 'MissingExercisesError';
  }
}

/** Inicia una sesión (con rutina o libre). Si ya hay una activa, devuelve esa: nunca hay dos. Si falta algún ejercicio, no escribe nada. */
export async function startWorkout(
  db: UserDb,
  deps: WriteDeps,
  input: { routine: RoutineData | null; resolve: (exerciseId: string) => ExerciseRef | undefined },
): Promise<string> {
  // Comprobar y escribir en una misma transacción: un doble toque no puede crear dos sesiones activas.
  return withWriteTx(db, async () => {
    const active = await findActiveWorkout(db);
    if (active) return active.id;
    const id = deps.uuid();
    const entries = await loadLastTimeEntries(db);
    const ops: WriteOp[] = [
      {
        entity: 'workout',
        op: 'upsert',
        data: {
          id,
          routineId: input.routine?.id ?? null,
          routineName: input.routine?.name ?? null,
          startedAt: deps.now().toISOString(),
          endedAt: null,
          status: 'active',
          notes: null,
        },
      },
    ];
    let position = 0;
    for (const item of input.routine?.items ?? []) {
      const ref = input.resolve(item.exerciseId);
      if (!ref) throw new MissingExercisesError();
      ops.push(...exerciseOps(deps, id, position++, ref, item.restS ?? null, item.target ?? null, findLastTime(ref.id, entries)));
    }
    await applyWrites(db, deps, ops);
    return id;
  });
}

export async function addExercise(db: UserDb, deps: WriteDeps, workoutId: string, ref: ExerciseRef): Promise<void> {
  const position = await db.workoutExercises.where('workoutId').equals(workoutId).count();
  const last = findLastTime(ref.id, await loadLastTimeEntries(db, workoutId));
  await applyWrites(db, deps, exerciseOps(deps, workoutId, position, ref, DEFAULT_REST_S, null, last));
}

/** Cambia el ejercicio en su lugar (mismo `id` y posición); sus series se rehacen para el nuevo. */
export async function swapExercise(db: UserDb, deps: WriteDeps, workoutExerciseId: string, ref: ExerciseRef): Promise<void> {
  await withWriteTx(db, async () => {
    const current = await db.workoutExercises.get(workoutExerciseId);
    if (!current) return;
    const oldSets = await db.workoutSets.where('workoutExerciseId').equals(workoutExerciseId).primaryKeys();
    const last = findLastTime(ref.id, await loadLastTimeEntries(db, current.workoutId));
    await applyWrites(db, deps, [
      ...oldSets.map((id): WriteOp => ({ entity: 'workoutSet', op: 'delete', id })),
      ...exerciseOps(deps, current.workoutId, current.position, ref, current.restS ?? DEFAULT_REST_S, null, last, workoutExerciseId),
    ]);
  });
}

export async function removeExercise(db: UserDb, deps: WriteDeps, workoutExerciseId: string): Promise<void> {
  await withWriteTx(db, async () => {
    const current = await db.workoutExercises.get(workoutExerciseId);
    if (!current) return;
    const rest = (await db.workoutExercises.where('workoutId').equals(current.workoutId).toArray())
      .filter((e) => e.id !== workoutExerciseId)
      .sort((a, b) => a.position - b.position);
    await applyWrites(db, deps, [
      { entity: 'workoutExercise', op: 'delete', id: workoutExerciseId },
      ...rest.flatMap((e, position): WriteOp[] => (e.position === position ? [] : [{ entity: 'workoutExercise', op: 'upsert', data: { ...e, position } }])),
    ]);
  });
}

/** `doneAt` solo al corregir una sesión terminada: la serie nace hecha, con la hora de aquella sesión. */
export async function addSet(db: UserDb, deps: WriteDeps, workoutExerciseId: string, doneAt: string | null = null): Promise<void> {
  await withWriteTx(db, async () => {
    const sets = (await db.workoutSets.where('workoutExerciseId').equals(workoutExerciseId).toArray()).sort((a, b) => a.position - b.position);
    const previous = sets[sets.length - 1];
    const values: SetValues = previous
      ? { weight: previous.weight, reps: previous.reps, durationS: previous.durationS, distanceM: previous.distanceM }
      : { ...EMPTY_VALUES };
    await applyWrites(db, deps, [newSet(deps, workoutExerciseId, sets.length, values, doneAt)]);
  });
}

export async function removeSet(db: UserDb, deps: WriteDeps, set: WorkoutSetData): Promise<void> {
  await withWriteTx(db, async () => {
    const rest = (await db.workoutSets.where('workoutExerciseId').equals(set.workoutExerciseId).toArray())
      .filter((s) => s.id !== set.id)
      .sort((a, b) => a.position - b.position);
    await applyWrites(db, deps, [
      { entity: 'workoutSet', op: 'delete', id: set.id },
      ...rest.flatMap((s, position): WriteOp[] => (s.position === position ? [] : [{ entity: 'workoutSet', op: 'upsert', data: { ...s, position } }])),
    ]);
  });
}

export type SetPatch = Partial<Pick<WorkoutSetData, 'weight' | 'reps' | 'durationS' | 'distanceM' | 'isWarmup' | 'doneAt'>>;

/**
 * Edita una serie: lee la fila actual y aplica solo el cambio, en una transacción. `set` puede ser una copia del
 * render anterior (p. ej. el campo se guarda al salir y enseguida se toca un botón). Si ya no existe, no la revive.
 * Los valores fuera de contrato (peso negativo, más de 1.000 kg…) lanzan y no se guardan.
 */
export async function updateSet(db: UserDb, deps: WriteDeps, set: WorkoutSetData, patch: SetPatch): Promise<void> {
  await withWriteTx(db, async () => {
    const current = await db.workoutSets.get(set.id);
    if (current) await applyWrites(db, deps, [{ entity: 'workoutSet', op: 'upsert', data: { ...current, ...patch } }]);
  });
}

export async function setDone(db: UserDb, deps: WriteDeps, set: WorkoutSetData, done: boolean): Promise<void> {
  await updateSet(db, deps, set, { doneAt: done ? deps.now().toISOString() : null });
}

export async function setWorkoutNotes(db: UserDb, deps: WriteDeps, workout: WorkoutData, notes: string | null): Promise<void> {
  await withWriteTx(db, async () => {
    const current = await db.workouts.get(workout.id);
    if (current) await applyWrites(db, deps, [{ entity: 'workout', op: 'upsert', data: { ...current, notes } }]);
  });
}

/** Termina la sesión. Sin `notes`, conserva las ya guardadas (las de la pantalla pueden ir un render atrás). */
export async function finishWorkout(db: UserDb, deps: WriteDeps, workoutId: string, notes?: string | null): Promise<void> {
  await withWriteTx(db, async () => {
    const workout = await db.workouts.get(workoutId);
    if (workout) await applyWrites(db, deps, [{ entity: 'workout', op: 'upsert', data: { ...workout, status: 'finished', endedAt: deps.now().toISOString(), ...(notes === undefined ? {} : { notes }) } }]);
  });
  await setRestEnd(db, null);
}

export async function discardWorkout(db: UserDb, deps: WriteDeps, workoutId: string): Promise<void> {
  await applyWrites(db, deps, [{ entity: 'workout', op: 'delete', id: workoutId }]);
  await setRestEnd(db, null);
}

function asRecordInput(set: WorkoutSetData): RecordSetInput {
  return { isWarmup: set.isWarmup, doneAt: set.doneAt, weight: set.weight, reps: set.reps, durationS: set.durationS, distanceM: set.distanceM };
}

/** Qué series de la sesión superan un récord del historial o de las series anteriores de la propia sesión. */
export async function recordsInWorkout(db: UserDb, detail: WorkoutDetail | null): Promise<Map<string, RecordKind>> {
  const result = new Map<string, RecordKind>();
  if (!detail) return result;
  const history = new Map<string, RecordSetInput[]>();
  for (const entry of await loadLastTimeEntries(db, detail.workout.id)) {
    history.set(entry.exerciseId, [...(history.get(entry.exerciseId) ?? []), ...entry.sets.map((s) => ({ ...s }))]);
  }
  for (const { exercise, sets } of detail.exercises) {
    const done = sets.filter((s) => s.doneAt !== null).sort((a, b) => Date.parse(a.doneAt ?? '') - Date.parse(b.doneAt ?? '') || a.position - b.position);
    for (const set of done) {
      const previous = history.get(exercise.exerciseId) ?? [];
      const kind = detectRecord(exercise.trackingType, previous, asRecordInput(set));
      if (kind) result.set(set.id, kind);
      history.set(exercise.exerciseId, [...previous, asRecordInput(set)]);
    }
  }
  return result;
}

/** Segundos que faltan, calculados desde la hora de término (no con un contador acumulado, CA-25). */
export function remainingSeconds(endsAtMs: number, nowMs: number): number {
  return Math.max(0, Math.ceil((endsAtMs - nowMs) / 1000));
}

export async function setRestEnd(db: UserDb, endsAtMs: number | null): Promise<void> {
  if (endsAtMs === null) await db.ui.delete(REST_KEY);
  else await db.ui.put({ key: REST_KEY, value: endsAtMs });
}

export async function getRestEnd(db: UserDb): Promise<number | null> {
  const row = await db.ui.get(REST_KEY);
  return typeof row?.value === 'number' ? row.value : null;
}

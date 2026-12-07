/** Reglas puras de rutinas (CA-16, CA-17) y de «Hoy». La persistencia va por `writes.ts`. */
import type { ExerciseTarget, RoutineData, RoutineItem, TrackingType } from '@app/shared';

export const DEFAULT_SETS = 3;
const WORK_SECONDS_PER_SET = 45;
const DEFAULT_REST_SECONDS = 60;
export const ROUTINE_NAME_MAX = 60;

/** Mueve un elemento sin mutar la lista; un índice fuera de rango la deja igual. */
export function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
  const copy = [...items];
  if (from < 0 || from >= copy.length || to < 0 || to >= copy.length) return copy;
  const [moved] = copy.splice(from, 1);
  if (moved === undefined) return copy;
  copy.splice(to, 0, moved);
  return copy;
}

export interface RoutineErrors {
  name?: true;
  exercises?: true;
  limit?: true;
}

export function validateRoutine(
  draft: { name: string; items: readonly RoutineItem[] },
  limit: { count: number; max: number; creating?: boolean },
): RoutineErrors {
  const errors: RoutineErrors = {};
  if (draft.name.trim() === '') errors.name = true;
  if (draft.items.length === 0) errors.exercises = true;
  if (limit.creating && limit.count >= limit.max) errors.limit = true;
  return errors;
}

export function summarizeRoutine(routine: Pick<RoutineData, 'items'>): { exercises: number; sets: number } {
  return {
    exercises: routine.items.length,
    sets: routine.items.reduce((sum, item) => sum + (item.target?.sets ?? DEFAULT_SETS), 0),
  };
}

/** Minutos aproximados: 45 s de trabajo por serie más el descanso (60 s si no hay), hacia arriba. */
export function estimateMinutes(routine: Pick<RoutineData, 'items'>): number {
  const seconds = routine.items.reduce(
    (sum, item) => sum + (item.target?.sets ?? DEFAULT_SETS) * (WORK_SECONDS_PER_SET + (item.restS ?? DEFAULT_REST_SECONDS)),
    0,
  );
  return Math.ceil(seconds / 60);
}

export function duplicateRoutine(source: RoutineData, id: string, position: number, suffix: string): RoutineData {
  const name = `${source.name.slice(0, ROUTINE_NAME_MAX - suffix.length)}${suffix}`;
  return { ...source, id, name, position, items: source.items.map((item) => ({ ...item })) };
}

/** La rutina que sigue a la última usada (por posición, con vuelta al principio); sin historial, la primera. */
export function nextRoutine(
  routines: readonly RoutineData[],
  workouts: readonly { routineId: string | null; startedAt: string }[],
): RoutineData | null {
  const ordered = [...routines].sort((a, b) => a.position - b.position);
  const first = ordered[0];
  if (!first) return null;
  const last = [...workouts].filter((w) => w.routineId !== null).sort((a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt))[0];
  const index = ordered.findIndex((r) => r.id === last?.routineId);
  if (index < 0) return first;
  return ordered[(index + 1) % ordered.length] ?? first;
}

export const MAX_ROUTINE_ITEMS = 50;
export const DEFAULT_ITEM_REST_S = 90;

/** Objetivo con el que entra un ejercicio nuevo a una rutina, según cómo se registra. */
export function defaultItem(exercise: { id: string; source: 'catalog' | 'custom'; trackingType: TrackingType }): RoutineItem {
  const target: ExerciseTarget =
    exercise.trackingType === 'time' ? { sets: DEFAULT_SETS, durationS: 30 } : exercise.trackingType === 'distance_time' ? { sets: 1, durationS: 1200 } : { sets: DEFAULT_SETS, reps: 10 };
  return { exerciseId: exercise.id, exerciseSource: exercise.source, target, restS: DEFAULT_ITEM_REST_S };
}

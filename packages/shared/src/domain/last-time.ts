/**
 * «La última vez» (RP-05, CA-18, CA-64): las series hechas del mismo ejercicio en la sesión terminada
 * más reciente. Devuelve el peso tal como se ingresó, sin convertir, para prellenar sin deriva.
 */
import type { Weight } from './units.ts';

export interface LastTimeSet {
  position: number;
  isWarmup: boolean;
  weight: Weight | null;
  reps: number | null;
  durationS: number | null;
  distanceM: number | null;
  doneAt: string | null;
}

/** Un ejercicio dentro de una sesión, con sus series (lo que une workout, workoutExercise y workoutSet). */
export interface LastTimeEntry {
  workoutId: string;
  workoutStatus: 'active' | 'finished';
  startedAt: string;
  exerciseId: string;
  sets: readonly LastTimeSet[];
}

export interface LastTime {
  workoutId: string;
  startedAt: string;
  /** Series hechas, por posición. Los calentamientos vienen marcados con `isWarmup`. */
  sets: LastTimeSet[];
}

export function findLastTime(
  exerciseId: string,
  entries: readonly LastTimeEntry[],
  options: { excludeWorkoutId?: string } = {},
): LastTime | null {
  let best: { time: number; result: LastTime } | null = null;
  for (const entry of entries) {
    if (entry.exerciseId !== exerciseId || entry.workoutStatus !== 'finished') continue;
    if (entry.workoutId === options.excludeWorkoutId) continue;
    const done = entry.sets.filter((set) => set.doneAt !== null).sort((a, b) => a.position - b.position);
    if (!done.some((set) => !set.isWarmup)) continue;
    const time = Date.parse(entry.startedAt);
    if (Number.isNaN(time)) continue;
    if (best === null || time > best.time) {
      best = { time, result: { workoutId: entry.workoutId, startedAt: entry.startedAt, sets: done } };
    }
  }
  return best?.result ?? null;
}

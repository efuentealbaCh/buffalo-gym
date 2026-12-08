import type { ValidatedMutation } from '@app/shared';
import type { SyncContext } from './types.ts';
import { SyncReject } from './types.ts';

type Limits = SyncContext['limits'];
type Volume = SyncContext['volume'];

export type LimitDetails = {
  limit: 'customExercises' | 'routines' | 'noteChars' | 'workouts' | 'exercisesPerWorkout' | 'setsPerExercise';
  max: number;
};

/** El campo de nota de cada entidad que lo tiene (CA-48). */
function noteOf(mutation: ValidatedMutation): string | null {
  if (mutation.op !== 'upsert') return null;
  const value = mutation.entity === 'exercisePref' ? mutation.data.note : mutation.entity === 'routine' || mutation.entity === 'workout' ? mutation.data.notes : null;
  return typeof value === 'string' ? value : null;
}

/** Cuenta caracteres (puntos de codigo), no unidades UTF-16, igual que `char_length` de la base. */
function charLength(text: string): number {
  let n = 0;
  for (const _ of text) n += 1;
  return n;
}

/** Si la nota de la mutacion pasa del tope, el detalle del rechazo; si no, null. Sin tocar la base. */
export function noteLimitViolation(mutation: ValidatedMutation, limits: Limits): LimitDetails | null {
  const note = noteOf(mutation);
  if (note === null || charLength(note) <= limits.noteChars) return null;
  return { limit: 'noteChars', max: limits.noteChars };
}

/** Rechazo por el limite de notas, si corresponde. */
export function assertNoteWithinLimit(mutation: ValidatedMutation, limits: Limits): void {
  const violation = noteLimitViolation(mutation, limits);
  if (violation) throw new SyncReject('LIMIT_EXCEEDED', violation);
}

/**
 * Detalle de un `LIMIT_EXCEEDED` ya guardado, recalculado desde la mutacion reenviada: la tabla de
 * idempotencia solo guarda el codigo, y el cliente necesita saber cual limite fue (CA-48).
 */
export function limitDetailsFor(mutation: ValidatedMutation, limits: Limits, volume?: Volume): LimitDetails | undefined {
  const note = noteLimitViolation(mutation, limits);
  if (note) return note;
  if (mutation.entity === 'customExercise') return { limit: 'customExercises', max: limits.customExercises };
  if (mutation.entity === 'routine') return { limit: 'routines', max: limits.routines };
  if (volume && mutation.entity === 'workout') return { limit: 'workouts', max: volume.workouts };
  if (volume && mutation.entity === 'workoutExercise') return { limit: 'exercisesPerWorkout', max: volume.exercisesPerWorkout };
  if (volume && mutation.entity === 'workoutSet') return { limit: 'setsPerExercise', max: volume.setsPerExercise };
  return undefined;
}

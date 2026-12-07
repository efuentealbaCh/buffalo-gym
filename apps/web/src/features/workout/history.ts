/** Historial de un ejercicio (CA-34): series hechas por sesión terminada, de la más nueva a la más vieja. */
import type { WorkoutSetData } from '@app/shared';
import type { UserDb } from '../../local-db/user-db.ts';

export interface ExerciseSession {
  workoutId: string;
  startedAt: string;
  sets: WorkoutSetData[];
}

export async function exerciseHistory(db: UserDb, exerciseId: string): Promise<ExerciseSession[]> {
  const entries = await db.workoutExercises.where('exerciseId').equals(exerciseId).toArray();
  const workouts = new Map((await db.workouts.where('status').equals('finished').toArray()).map((w) => [w.id, w]));
  const sessions: ExerciseSession[] = [];
  for (const entry of entries) {
    const workout = workouts.get(entry.workoutId);
    if (!workout) continue;
    const sets = (await db.workoutSets.where('workoutExerciseId').equals(entry.id).toArray())
      .filter((s) => s.doneAt !== null)
      .sort((a, b) => a.position - b.position);
    if (sets.length > 0) sessions.push({ workoutId: workout.id, startedAt: workout.startedAt, sets });
  }
  return sessions.sort((a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt));
}

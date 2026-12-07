import type { ExerciseView } from '../catalog/exercises.ts';
import type { ExerciseRef } from '../workout/workout.ts';

/** De la vista de un ejercicio a lo mínimo que necesita una sesión. */
export function exerciseRefOf(view: ExerciseView | undefined): ExerciseRef | undefined {
  return view ? { id: view.id, source: view.source, name: view.name, trackingType: view.trackingType } : undefined;
}

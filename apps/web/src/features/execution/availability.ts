import { type ExecutionMedia, type ExerciseMediaManifest, executionMediaOf, isDemoEligible, techniqueTipsOf } from '@app/shared';
import type { ExerciseView } from '../catalog/exercises.ts';

export type ExecutionSubject = Pick<ExerciseView, 'source' | 'nameEn' | 'bodyPart' | 'primaryMuscle' | 'instructions'>;

export interface ExecutionAvailability {
  media: ExecutionMedia | null;
  hasTips: boolean;
  /** Si el ejercicio lleva el botón «Ver ejecución» (D8 del ADR 0015). */
  visible: boolean;
}

/**
 * Qué se ve de un ejercicio: con medio, botón; sin medio pero con consejos, botón (la hoja abre en Consejos);
 * ejercicio propio, cardio, estiramiento o movilidad, nada.
 */
export function executionAvailability(exercise: ExecutionSubject, manifest: ExerciseMediaManifest): ExecutionAvailability {
  const none = { media: null, hasTips: false, visible: false };
  if (exercise.source !== 'catalog' || !exercise.nameEn) return none;
  if (!isDemoEligible({ bodyPart: exercise.bodyPart, primaryMuscle: exercise.primaryMuscle, nameEn: exercise.nameEn })) return none;
  const media = executionMediaOf(manifest, exercise.nameEn);
  const hasTips = techniqueTipsOf(exercise.instructions) !== null;
  return { media, hasTips, visible: media !== null || hasTips };
}

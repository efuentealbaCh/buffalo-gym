import { type ExecutionMedia, type ExerciseMediaManifest, type ResolvedAnimation, executionMediaOf, isDemoEligible, techniqueTipsOf } from '@app/shared';
import type { ExerciseView } from '../catalog/exercises.ts';

/** El medio de la UI más su fuente: el crédito se elige por fuente (Everkinetic) y, si no, por licencia. */
export type DemoMedia = ExecutionMedia & { sourceId: string };

/** `executionMediaOf` con la fuente del ejercicio (el contrato compartido no la trae). */
export function demoMediaOf(manifest: ExerciseMediaManifest, nameEn: string | undefined): DemoMedia | null {
  const media = executionMediaOf(manifest, nameEn);
  const item = manifest.items.find((it) => it.status === 'active' && it.nameEn === nameEn);
  return media && item ? { ...media, sourceId: item.sourceId } : null;
}

export type ExecutionSubject = Pick<ExerciseView, 'source' | 'nameEn' | 'bodyPart' | 'primaryMuscle' | 'instructions'>;

export interface ExecutionAvailability {
  /** Animación propia activa (ADR 0016 D4): gana sobre los medios de terceros. */
  animation: ResolvedAnimation | null;
  /** Poses o clip de terceros; `null` si hay animación propia (precedencia: propia > clip > poses). */
  media: DemoMedia | null;
  hasTips: boolean;
  /** Si el ejercicio lleva el botón «Ver ejecución» (D8 del ADR 0015). */
  visible: boolean;
}

/**
 * Qué se ve de un ejercicio: con animación propia, botón y animación; si no, con medio, botón; sin ninguno pero con
 * consejos, botón (la hoja abre en Consejos); ejercicio propio, cardio, estiramiento o movilidad, nada.
 * Precedencia (ADR 0016 D4): animación propia > clip > poses.
 */
export function executionAvailability(exercise: ExecutionSubject, manifest: ExerciseMediaManifest, animations?: ReadonlyMap<string, ResolvedAnimation>): ExecutionAvailability {
  const none = { animation: null, media: null, hasTips: false, visible: false };
  if (exercise.source !== 'catalog' || !exercise.nameEn) return none;
  if (!isDemoEligible({ bodyPart: exercise.bodyPart, primaryMuscle: exercise.primaryMuscle, nameEn: exercise.nameEn })) return none;
  const animation = animations?.get(exercise.nameEn) ?? null;
  const media = animation ? null : demoMediaOf(manifest, exercise.nameEn);
  const hasTips = techniqueTipsOf(exercise.instructions) !== null;
  return { animation, media, hasTips, visible: animation !== null || media !== null || hasTips };
}

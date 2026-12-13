import { type AnimationLibrary, type ResolvedAnimation, animationLibrarySchema, exerciseMap, indexAnimations } from '@app/shared';
import curl from '../../../assets/exercise-animation/patterns/elbow-flexion.json';
import squat from '../../../assets/exercise-animation/patterns/squat.json';
import { type FigureMuscle, figureMuscles } from './figure.ts';

/** Los dos patrones semilla (borradores), listos para las pruebas. */
export const seedLibrary: AnimationLibrary = animationLibrarySchema.parse([squat, curl]);
export const seedDrafts = indexAnimations(seedLibrary, { includeDraft: true });

export function seed(nameEn: 'Barbell back squat' | 'Dumbbell curl'): ResolvedAnimation {
  const anim = seedDrafts.get(nameEn);
  if (!anim) throw new Error(`falta la semilla ${nameEn}`);
  return anim;
}

export const squatMuscles: FigureMuscle[] = figureMuscles(exerciseMap('quadriceps', ['glutes', 'spinal_erectors']));

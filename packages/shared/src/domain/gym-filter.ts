/** Filtro «Mi gimnasio» (RP-01, CA-15): solo ejercicios para los que se tiene todo el equipamiento. */
import { ALWAYS_AVAILABLE_EQUIPMENT } from '../taxonomy.ts';

const alwaysAvailable: ReadonlySet<string> = new Set(ALWAYS_AVAILABLE_EQUIPMENT);

export function isAvailableInMyGym(required: readonly string[], mine: readonly string[]): boolean {
  const owned = new Set(mine);
  return required.every((item) => alwaysAvailable.has(item) || owned.has(item));
}

export function filterByMyGym<T extends { equipment: readonly string[] }>(
  exercises: readonly T[],
  settings: { myGymEnabled: boolean; equipment: readonly string[] },
): T[] {
  if (!settings.myGymEnabled) return [...exercises];
  return exercises.filter((exercise) => isAvailableInMyGym(exercise.equipment, settings.equipment));
}

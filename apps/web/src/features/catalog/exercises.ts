/** Vista unificada de ejercicios (catálogo + propios + preferencias) y sus filtros: funciones puras (CA-08 a CA-15). */
import {
  type BodyPart,
  type CatalogExercise,
  type CustomExerciseData,
  type Equipment,
  type ExercisePrefData,
  type Muscle,
  type TrackingType,
  filterByMyGym,
  matchesQuery,
  normalizeText,
  sortExercisesForPicker,
} from '@app/shared';

export interface ExerciseView {
  id: string;
  source: 'catalog' | 'custom';
  name: string;
  nameEn: string | undefined;
  /** Alias del catálogo. */
  aliases: string[];
  /** Alias que puso la persona (solo ella los ve, CA-14). */
  userAliases: string[];
  bodyPart: BodyPart;
  primaryMuscle: Muscle;
  secondaryMuscles: Muscle[];
  equipment: Equipment[];
  trackingType: TrackingType;
  instructions: string[];
  isCore: boolean;
  favorite: boolean;
  note: string | null;
  /** Retirado del catálogo: no se lista, pero rutinas e historial viejos lo siguen resolviendo. */
  retired: boolean;
  /** Texto de búsqueda ya normalizado. */
  searchText: string;
}

export interface ExerciseFilters {
  query: string;
  bodyPart: BodyPart | null;
  muscle: Muscle | null;
  equipment: Equipment | null;
}

export const NO_FILTERS: ExerciseFilters = { query: '', bodyPart: null, muscle: null, equipment: null };

export function hasActiveFilters(filters: ExerciseFilters): boolean {
  return filters.query.trim() !== '' || filters.bodyPart !== null || filters.muscle !== null || filters.equipment !== null;
}

export function buildExerciseViews(
  catalog: readonly CatalogExercise[],
  customs: readonly CustomExerciseData[],
  prefs: readonly ExercisePrefData[],
): ExerciseView[] {
  const prefById = new Map(prefs.map((pref) => [pref.exerciseId, pref]));
  const make = (
    base: Pick<ExerciseView, 'id' | 'source' | 'name' | 'nameEn' | 'aliases' | 'bodyPart' | 'primaryMuscle' | 'secondaryMuscles' | 'equipment' | 'trackingType' | 'instructions' | 'isCore' | 'retired'>,
  ): ExerciseView => {
    const pref = prefById.get(base.id);
    const userAliases = pref?.aliases ?? [];
    return {
      ...base,
      userAliases,
      favorite: pref?.favorite ?? false,
      note: pref?.note ?? null,
      searchText: normalizeText([base.name, base.nameEn ?? '', ...base.aliases, ...userAliases].join(' ')),
    };
  };
  return [
    ...catalog.map((e) =>
      make({
        id: e.id,
        source: 'catalog',
        name: e.name,
        nameEn: e.nameEn,
        aliases: e.aliases,
        bodyPart: e.bodyPart,
        primaryMuscle: e.primaryMuscle,
        secondaryMuscles: e.secondaryMuscles,
        equipment: e.equipment,
        trackingType: e.trackingType,
        instructions: e.instructions,
        isCore: e.isCore,
        retired: e.status === 'retired',
      }),
    ),
    ...customs.map((e) =>
      make({
        id: e.id,
        source: 'custom',
        name: e.name,
        nameEn: undefined,
        aliases: [],
        bodyPart: e.bodyPart,
        primaryMuscle: e.primaryMuscle,
        secondaryMuscles: e.secondaryMuscles,
        equipment: e.equipment,
        trackingType: e.trackingType,
        instructions: [],
        isCore: false,
        retired: false,
      }),
    ),
  ];
}

/** Lo que cumple TODOS los filtros y «Mi gimnasio»; los retirados no aparecen. */
export function filterExercises(
  views: readonly ExerciseView[],
  filters: ExerciseFilters,
  settings: { myGymEnabled: boolean; equipment: readonly string[] },
): ExerciseView[] {
  const matching = views.filter(
    (v) =>
      !v.retired &&
      (filters.bodyPart === null || v.bodyPart === filters.bodyPart) &&
      (filters.muscle === null || v.primaryMuscle === filters.muscle || v.secondaryMuscles.includes(filters.muscle)) &&
      (filters.equipment === null || v.equipment.includes(filters.equipment)) &&
      matchesQuery(filters.query, [v.searchText]),
  );
  return filterByMyGym(matching, settings);
}

/** Favoritos, luego los más usados recientemente y luego por nombre (CA-13). */
export function sortForPicker(views: readonly ExerciseView[], lastUsedAt: ReadonlyMap<string, string>): ExerciseView[] {
  const favorites = new Set(views.filter((v) => v.favorite).map((v) => v.id));
  return sortExercisesForPicker(views, { favorites, lastUsedAt });
}

/** Último uso de cada ejercicio: el inicio de la sesión más reciente que lo incluyó. */
export function lastUsedByExercise(
  workouts: readonly { id: string; startedAt: string }[],
  workoutExercises: readonly { workoutId: string; exerciseId: string }[],
): Map<string, string> {
  const startedAt = new Map(workouts.map((w) => [w.id, w.startedAt]));
  const result = new Map<string, string>();
  for (const we of workoutExercises) {
    const at = startedAt.get(we.workoutId);
    if (at === undefined) continue;
    const current = result.get(we.exerciseId);
    if (current === undefined || Date.parse(at) > Date.parse(current)) result.set(we.exerciseId, at);
  }
  return result;
}

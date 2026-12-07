import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo } from 'react';
import { useUserData } from '../user-data/UserData.tsx';
import { useCatalog } from './CatalogProvider.tsx';
import { type ExerciseView, buildExerciseViews, lastUsedByExercise } from './exercises.ts';

/** Catálogo + ejercicios propios + preferencias, reactivos y siempre desde IndexedDB. */
export function useExercises() {
  const { db } = useUserData();
  const catalog = useCatalog();
  const customs = useLiveQuery(() => db.customExercises.toArray(), [db]);
  const prefs = useLiveQuery(() => db.exercisePrefs.toArray(), [db]);
  const usage = useLiveQuery(async () => {
    const [workouts, exercises] = await Promise.all([db.workouts.toArray(), db.workoutExercises.toArray()]);
    return lastUsedByExercise(workouts, exercises);
  }, [db]);

  const loading = catalog.exercises === undefined || customs === undefined || prefs === undefined || usage === undefined;
  const views = useMemo(() => (loading ? [] : buildExerciseViews(catalog.exercises ?? [], customs ?? [], prefs ?? [])), [loading, catalog.exercises, customs, prefs]);
  const byId = useMemo(() => new Map<string, ExerciseView>(views.map((v) => [v.id, v])), [views]);
  return { views, byId, lastUsed: usage ?? new Map<string, string>(), loading, catalog };
}

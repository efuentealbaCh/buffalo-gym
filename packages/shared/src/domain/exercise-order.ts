/**
 * Orden del selector y de «Mis ejercicios» (RP-03, CA-13): favoritos, luego usados (el más reciente
 * primero) y luego el resto por nombre sin tildes.
 */
import { normalizeText } from './normalize.ts';

export interface ExerciseOrderContext {
  favorites: ReadonlySet<string>;
  /** Último uso por id de ejercicio (ISO). Un ejercicio sin entrada no se ha usado. */
  lastUsedAt: ReadonlyMap<string, string>;
}

function rank(id: string, context: ExerciseOrderContext): number {
  if (context.favorites.has(id)) return 0;
  return context.lastUsedAt.has(id) ? 1 : 2;
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function sortExercisesForPicker<T extends { id: string; name: string }>(
  exercises: readonly T[],
  context: ExerciseOrderContext,
): T[] {
  return [...exercises].sort((a, b) => {
    const byRank = rank(a.id, context) - rank(b.id, context);
    if (byRank !== 0) return byRank;
    const usedA = Date.parse(context.lastUsedAt.get(a.id) ?? '');
    const usedB = Date.parse(context.lastUsedAt.get(b.id) ?? '');
    const hasA = !Number.isNaN(usedA);
    const hasB = !Number.isNaN(usedB);
    if (hasA !== hasB) return hasA ? -1 : 1; // usados antes que no usados, dentro de los favoritos
    if (hasA && hasB && usedA !== usedB) return usedB - usedA;
    return compareText(normalizeText(a.name), normalizeText(b.name)) || compareText(a.id, b.id);
  });
}

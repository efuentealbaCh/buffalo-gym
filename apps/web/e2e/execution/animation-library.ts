import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

interface PatternExercise {
  nameEn: string;
  status: string;
  reviewedAt?: string;
}
interface Pattern {
  id: string;
  exercises: PatternExercise[];
}

/**
 * Nombre en el catálogo real (CSV) → nombre en el catálogo simulado (`api/mock/catalog-fixture.ts` usa mayúsculas en cada
 * palabra, por eso no coincide con las animaciones). Solo estos se activan; el resto queda en borrador.
 */
export const ACTIVATED: Record<string, string> = {
  'Barbell bench press': 'Barbell Bench Press',
  'Pull-up': 'Pull-up',
};

const patternsDir = join(import.meta.dirname, '../../src/assets/exercise-animation/patterns');

/**
 * Los patrones REALES del repositorio, con los ejercicios de `ACTIVATED` (más `extra`, mismo formato) en `active`. Sustituye
 * el chunk diferido `library-data` del build: hoy todo está en `draft` y la app no mostraría ninguna animación.
 */
export function activatedLibrarySource(extra: Record<string, string> = {}): string {
  const activated: Record<string, string> = { ...ACTIVATED, ...extra };
  const patterns = readdirSync(patternsDir)
    .filter((file) => file.endsWith('.json'))
    .sort()
    .map((file) => JSON.parse(readFileSync(join(patternsDir, file), 'utf8')) as Pattern);
  const pending = new Set(Object.keys(activated));
  for (const pattern of patterns) {
    pattern.exercises = pattern.exercises.map((exercise) => {
      const renamed = activated[exercise.nameEn];
      if (!renamed) return exercise;
      pending.delete(exercise.nameEn);
      return { ...exercise, nameEn: renamed, status: 'active', reviewedAt: '2026-12-25' };
    });
  }
  if (pending.size > 0) throw new Error(`sin patrón: ${[...pending].join(', ')}`);
  return `export const rawPatterns = ${JSON.stringify(patterns)};`;
}

import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import {
  ANIMATION_LIMITS,
  animationLibrarySchema,
  animationPatternSchema,
  checkAnimation,
  indexAnimations,
  isDemoEligible,
  mapCsvBodyPart,
  mapCsvMuscle,
} from '@app/shared';
import { describe, expect, it } from 'vitest';

/** Datos reales (ADR 0016 D6): cada archivo de `assets/exercise-animation/patterns` se valida, se resuelve y se comprueba. */
const repoRoot = path.resolve(process.cwd(), '../..');
const patternsDir = path.join(process.cwd(), 'src/assets/exercise-animation/patterns');
const files = readdirSync(patternsDir).filter((f) => f.endsWith('.json')).sort();
const read = (file: string) => readFileSync(path.join(patternsDir, file), 'utf8');

const rows = (csv: string) => csv.trim().split('\n').map((line) => line.split(';'));
const namesCsv = rows(readFileSync(path.join(repoRoot, 'catalog/own/nombres-ejercicios.csv'), 'utf8')).slice(1);
const catalog = new Map(
  namesCsv.map(([, nameEn, bodyPart, muscle]) => [nameEn!, { nameEn: nameEn!, bodyPart: mapCsvBodyPart(bodyPart ?? ''), primaryMuscle: mapCsvMuscle(muscle ?? '') }]),
);
const coreNames = new Set(
  rows(readFileSync(path.join(repoRoot, 'catalog/own/overrides.csv'), 'utf8'))
    .slice(1)
    .filter((r) => r[2] === 'si')
    .map((r) => r[0]!),
);
const eligible = [...catalog.values()].filter((e) => e.bodyPart && e.primaryMuscle && isDemoEligible({ bodyPart: e.bodyPart, primaryMuscle: e.primaryMuscle, nameEn: e.nameEn }));

describe('biblioteca de animaciones: datos reales', () => {
  it('hay al menos los dos patrones semilla', () => {
    expect(files).toEqual(expect.arrayContaining(['elbow-flexion.json', 'squat.json']));
  });

  it('el nombre de cada archivo es el id de su patrón', () => {
    for (const file of files) expect(animationPatternSchema.parse(JSON.parse(read(file))).id, file).toBe(file.replace(/\.json$/u, ''));
  });

  it('la biblioteca completa pasa el esquema (ids únicos, un patrón por ejercicio) y pesa ≤ 160 KB', () => {
    const library = files.map((f) => JSON.parse(read(f)) as unknown);
    expect(animationLibrarySchema.safeParse(library).success).toBe(true);
    expect(files.reduce((sum, f) => sum + Buffer.byteLength(read(f)), 0)).toBeLessThanOrEqual(ANIMATION_LIMITS.libraryMaxBytes);
  });

  describe.each(files)('%s', (file) => {
    const pattern = animationPatternSchema.parse(JSON.parse(read(file)));

    it('pesa ≤ 10 KB', () => {
      expect(Buffer.byteLength(read(file))).toBeLessThanOrEqual(ANIMATION_LIMITS.patternFileMaxBytes);
    });

    it('cada ejercicio resuelto pesa ≤ 3 KB y checkAnimation() no da incidencias', () => {
      const animations = indexAnimations([pattern], { includeDraft: true });
      expect(animations.size).toBe(pattern.exercises.filter((e) => e.status !== 'retired').length);
      for (const [nameEn, anim] of animations) {
        expect(Buffer.byteLength(JSON.stringify(anim)), nameEn).toBeLessThanOrEqual(ANIMATION_LIMITS.resolvedMaxBytes);
        expect(checkAnimation(anim), nameEn).toEqual([]);
      }
    });

    it('cada nameEn existe en nombres-ejercicios.csv y es elegible para demostración', () => {
      for (const { nameEn } of pattern.exercises) {
        const row = catalog.get(nameEn);
        expect(row, `${nameEn} no está en el catálogo`).toBeDefined();
        expect(eligible.some((e) => e.nameEn === nameEn), `${nameEn} no es elegible`).toBe(true);
      }
    });
  });

  it('informe de cobertura (no falla)', () => {
    const library = animationLibrarySchema.parse(files.map((f) => JSON.parse(read(f))));
    const all = library.flatMap((p) => p.exercises);
    const active = new Set(all.filter((e) => e.status === 'active').map((e) => e.nameEn));
    const draft = new Set(all.filter((e) => e.status === 'draft').map((e) => e.nameEn));
    const core = [...coreNames].filter((n) => eligible.some((e) => e.nameEn === n));
    console.info(`animaciones: elegibles ${eligible.length} | con animación activa ${active.size} | borrador ${draft.size} | núcleo activo ${core.filter((n) => active.has(n)).length}/${core.length}`);
    expect(eligible.length).toBeGreaterThan(0);
  });
});

import { describe, expect, it } from 'vitest';
import { catalogExerciseSchema, catalogResponseSchema, catalogSourceSchema } from './catalog.ts';
import { ID_1, ID_2 } from './fixtures.ts';

const exercise = {
  id: ID_1,
  sourceId: 'own',
  name: 'Press de banca con barra',
  nameEn: 'Barbell bench press',
  aliases: ['banca'],
  bodyPart: 'chest',
  primaryMuscle: 'pectorals',
  secondaryMuscles: ['triceps'],
  equipment: ['barbell', 'bench'],
  trackingType: 'weight_reps',
  instructions: [],
  isCore: true,
  status: 'published',
};
const source = {
  id: 'own',
  name: 'Lista propia de Buffalo Gym',
  licenseName: 'Apache-2.0',
  licenseUrl: null,
  attributionText: 'Nombres de ejercicios escritos para Buffalo Gym',
  attributionUrl: null,
};

describe('catálogo', () => {
  it('acepta un ejercicio válido y uno retirado con reemplazo', () => {
    expect(catalogExerciseSchema.safeParse(exercise).success).toBe(true);
    expect(catalogExerciseSchema.safeParse({ ...exercise, status: 'retired', replacedBy: ID_2 }).success).toBe(true);
  });

  it('valida taxonomía y límites de la base', () => {
    expect(catalogExerciseSchema.safeParse({ ...exercise, bodyPart: 'pecho' }).success).toBe(false);
    expect(catalogExerciseSchema.safeParse({ ...exercise, primaryMuscle: 'dorsal ancho' }).success).toBe(false);
    expect(catalogExerciseSchema.safeParse({ ...exercise, secondaryMuscles: ['x'] }).success).toBe(false);
    expect(catalogExerciseSchema.safeParse({ ...exercise, equipment: [] }).success).toBe(false);
    expect(catalogExerciseSchema.safeParse({ ...exercise, equipment: ['banco'] }).success).toBe(false);
    expect(catalogExerciseSchema.safeParse({ ...exercise, trackingType: 'tiempo' }).success).toBe(false);
    expect(catalogExerciseSchema.safeParse({ ...exercise, name: 'x' }).success).toBe(false);
    expect(catalogExerciseSchema.safeParse({ ...exercise, name: 'x'.repeat(81) }).success).toBe(false);
    expect(catalogExerciseSchema.safeParse({ ...exercise, nameEn: 'x'.repeat(81) }).success).toBe(false);
    expect(catalogExerciseSchema.safeParse({ ...exercise, aliases: Array.from({ length: 21 }, (_, i) => `a${i}`) }).success).toBe(false);
    expect(catalogExerciseSchema.safeParse({ ...exercise, status: 'draft' }).success).toBe(false);
  });

  it('instrucciones: [] o la tupla de 4 consejos (ADR 0014)', () => {
    expect(catalogExerciseSchema.safeParse({ ...exercise, instructions: [] }).success).toBe(true);
    expect(catalogExerciseSchema.safeParse({ ...exercise, instructions: ['a'] }).success).toBe(false);
    expect(catalogExerciseSchema.safeParse({ ...exercise, instructions: ['a', 'b', 'c'] }).success).toBe(false);
    expect(catalogExerciseSchema.safeParse({ ...exercise, instructions: ['a', 'b', 'c', 'd'] }).success).toBe(true);
    expect(catalogExerciseSchema.safeParse({ ...exercise, instructions: ['a', 'b', 'c', 'd', 'e'] }).success).toBe(false);
  });

  it('GET /catalog lleva versión, fuentes y ejercicios', () => {
    expect(catalogSourceSchema.safeParse(source).success).toBe(true);
    expect(catalogResponseSchema.safeParse({ version: 1, sources: [source], exercises: [exercise] }).success).toBe(true);
    expect(catalogResponseSchema.safeParse({ version: 0, sources: [], exercises: [] }).success).toBe(false);
  });
});

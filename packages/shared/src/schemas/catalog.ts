/** Catálogo común (ADR 0007). */
import { z } from 'zod';
import { bodyPartSchema, equipmentSchema, muscleSchema, trackingTypeSchema } from '../taxonomy.ts';
import { catalogInstructionsSchema } from '../technique.ts';
import { uuidSchema } from './common.ts';

export const catalogSourceSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]{2,30}$/u),
  name: z.string(),
  licenseName: z.string(),
  licenseUrl: z.string().nullable(),
  attributionText: z.string(),
  attributionUrl: z.string().nullable(),
});

export const catalogExerciseSchema = z.object({
  id: uuidSchema,
  sourceId: z.string(),
  name: z.string().min(2).max(80),
  nameEn: z.string().max(80).optional(),
  aliases: z.array(z.string().min(1).max(40)).max(20),
  bodyPart: bodyPartSchema,
  primaryMuscle: muscleSchema,
  secondaryMuscles: z.array(muscleSchema),
  equipment: z.array(equipmentSchema).min(1),
  trackingType: trackingTypeSchema,
  /** `[]` o los 4 consejos de técnica en el orden de `TECHNIQUE_SECTIONS` (ADR 0014). */
  instructions: catalogInstructionsSchema,
  isCore: z.boolean(),
  status: z.enum(['published', 'retired']),
  replacedBy: uuidSchema.optional(),
});
export type CatalogExercise = z.infer<typeof catalogExerciseSchema>;

/** `GET /catalog` (con ETag = versión; 304 si coincide `If-None-Match`). */
export const catalogResponseSchema = z.object({
  version: z.number().int().positive(),
  sources: z.array(catalogSourceSchema),
  exercises: z.array(catalogExerciseSchema),
});
export type CatalogResponse = z.infer<typeof catalogResponseSchema>;

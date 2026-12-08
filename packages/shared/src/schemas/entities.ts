/**
 * Las 7 entidades propias sincronizables (ADR 0006): forma de `data` en push y en pull.
 * No incluyen `userId`, `seq` ni sellos de tiempo del servidor; el peso viaja como `{amount, unit}`.
 */
import { z } from 'zod';
import {
  bodyPartSchema,
  equipmentSchema,
  muscleSchema,
  trackingTypeSchema,
} from '../taxonomy.ts';
import { isoDateTimeSchema, textSchema, uuidSchema, weightSchema, weightUnitSchema } from './common.ts';

/** Entidades que admite /sync/push y /sync/pull. */
export const SYNC_ENTITIES = [
  'customExercise',
  'exercisePref',
  'userSettings',
  'routine',
  'workout',
  'workoutExercise',
  'workoutSet',
] as const;
export type SyncEntity = (typeof SYNC_ENTITIES)[number];
export const syncEntitySchema = z.enum(SYNC_ENTITIES);

export const exerciseSourceSchema = z.enum(['catalog', 'custom']);
export const themeSchema = z.enum(['dark', 'light', 'system']);

const NOTE_MAX = 4000; // tope de la base; la API aplica además `limits.noteChars`
const positionSchema = z.number().int().min(0).max(99);
const restSecondsSchema = z.number().int().min(0).max(900);
const nullableNote = textSchema.max(NOTE_MAX).nullable().default(null);

/** Objetivo de un ejercicio en una rutina o sesión (jsonb): todo opcional. */
export const exerciseTargetSchema = z.object({
  sets: z.number().int().min(1).max(99).optional(),
  reps: z.number().int().min(0).max(1000).optional(),
  durationS: z.number().int().min(0).max(86_400).optional(),
  distanceM: z.number().min(0).max(1_000_000).optional(),
  weight: weightSchema.optional(),
});
export type ExerciseTarget = z.infer<typeof exerciseTargetSchema>;

export const customExerciseDataSchema = z.object({
  id: uuidSchema,
  name: textSchema.min(1).max(80),
  bodyPart: bodyPartSchema,
  primaryMuscle: muscleSchema,
  secondaryMuscles: z.array(muscleSchema).default([]),
  equipment: z.array(equipmentSchema).min(1),
  trackingType: trackingTypeSchema,
});
export type CustomExerciseData = z.infer<typeof customExerciseDataSchema>;

/** Su id de sincronización es `exerciseId`. */
export const exercisePrefDataSchema = z.object({
  exerciseId: uuidSchema,
  exerciseSource: exerciseSourceSchema,
  favorite: z.boolean().default(false),
  note: textSchema.max(NOTE_MAX).nullable().default(null),
  aliases: z.array(textSchema.min(1).max(40)).max(10).default([]),
});
export type ExercisePrefData = z.infer<typeof exercisePrefDataSchema>;

/** Su id de sincronización es el `userId`. */
export const userSettingsDataSchema = z.object({
  weightUnit: weightUnitSchema.default('kg'),
  theme: themeSchema.default('dark'),
  equipment: z.array(equipmentSchema).default([]),
  myGymEnabled: z.boolean().default(false),
});
export type UserSettingsData = z.infer<typeof userSettingsDataSchema>;

export const routineItemSchema = z.object({
  exerciseId: uuidSchema,
  exerciseSource: exerciseSourceSchema,
  target: exerciseTargetSchema.nullable().optional(),
  restS: restSecondsSchema.nullable().optional(),
});
export type RoutineItem = z.infer<typeof routineItemSchema>;

/** Se sincroniza como documento. */
export const routineDataSchema = z.object({
  id: uuidSchema,
  name: textSchema.min(1).max(60),
  notes: nullableNote,
  position: z.number().int().min(0),
  items: z.array(routineItemSchema).max(50),
});
export type RoutineData = z.infer<typeof routineDataSchema>;

export const workoutStatusSchema = z.enum(['active', 'finished']);

export const workoutDataSchema = z
  .object({
    id: uuidSchema,
    routineId: uuidSchema.nullable().default(null),
    routineName: textSchema.max(60).nullable().default(null),
    startedAt: isoDateTimeSchema,
    endedAt: isoDateTimeSchema.nullable().default(null),
    status: workoutStatusSchema,
    notes: nullableNote,
  })
  .superRefine((workout, ctx) => {
    if (workout.status === 'finished' && workout.endedAt === null) {
      ctx.addIssue({ code: 'custom', path: ['endedAt'], message: 'Una sesión terminada necesita fin' });
    }
    if (workout.endedAt !== null && Date.parse(workout.endedAt) < Date.parse(workout.startedAt)) {
      ctx.addIssue({ code: 'custom', path: ['endedAt'], message: 'El fin no puede ser anterior al inicio' });
    }
  });
export type WorkoutData = z.infer<typeof workoutDataSchema>;

export const workoutExerciseDataSchema = z.object({
  id: uuidSchema,
  workoutId: uuidSchema,
  position: positionSchema,
  exerciseId: uuidSchema,
  exerciseSource: exerciseSourceSchema,
  /** Copia del nombre: el pasado no cambia (CA-17). */
  exerciseName: textSchema.min(1).max(80),
  trackingType: trackingTypeSchema,
  restS: restSecondsSchema.nullable().default(null),
  target: exerciseTargetSchema.nullable().default(null),
});
export type WorkoutExerciseData = z.infer<typeof workoutExerciseDataSchema>;

/** Hasta 2 decimales, sin errores de coma flotante. */
const distanceSchema = z
  .number()
  .min(0)
  .max(1_000_000)
  .refine((value) => Math.round(value * 100) / 100 === value, { message: 'Hasta 2 decimales' });

export const workoutSetDataSchema = z.object({
  id: uuidSchema,
  workoutExerciseId: uuidSchema,
  position: positionSchema,
  isWarmup: z.boolean().default(false),
  /** `{amount, unit}` tal como se ingresó; el kg exacto lo calcula la base (ADR 0010). */
  weight: weightSchema.nullable().default(null),
  reps: z.number().int().min(0).max(1000).nullable().default(null),
  durationS: z.number().int().min(0).max(86_400).nullable().default(null),
  distanceM: distanceSchema.nullable().default(null),
  doneAt: isoDateTimeSchema.nullable().default(null),
});
export type WorkoutSetData = z.infer<typeof workoutSetDataSchema>;

/** `data` por entidad (para validar una mutación o un cambio de pull). */
export const ENTITY_DATA_SCHEMAS = {
  customExercise: customExerciseDataSchema,
  exercisePref: exercisePrefDataSchema,
  userSettings: userSettingsDataSchema,
  routine: routineDataSchema,
  workout: workoutDataSchema,
  workoutExercise: workoutExerciseDataSchema,
  workoutSet: workoutSetDataSchema,
} as const satisfies Record<SyncEntity, z.ZodType>;

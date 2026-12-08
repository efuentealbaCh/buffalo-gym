/** Postgres no admite el byte nulo en texto: ningún texto libre que llegue a la base lo acepta. */
import { describe, expect, it } from 'vitest';
import { displayNameSchema } from './common.ts';
import { patchDeviceRequestSchema } from './devices.ts';
import {
  customExerciseDataSchema,
  exercisePrefDataSchema,
  routineDataSchema,
  workoutDataSchema,
  workoutExerciseDataSchema,
} from './entities.ts';

const BAD = 'a\u0000b';

describe('texto libre sin byte nulo', () => {
  it.each([
    ['displayName', displayNameSchema],
    ['device.name', patchDeviceRequestSchema.shape.name],
    ['customExercise.name', customExerciseDataSchema.shape.name],
    ['exercisePref.note', exercisePrefDataSchema.shape.note],
    ['exercisePref.aliases', exercisePrefDataSchema.shape.aliases],
    ['routine.name', routineDataSchema.shape.name],
    ['routine.notes', routineDataSchema.shape.notes],
    ['workout.routineName', workoutDataSchema.shape.routineName],
    ['workout.notes', workoutDataSchema.shape.notes],
    ['workoutExercise.exerciseName', workoutExerciseDataSchema.shape.exerciseName],
  ])('%s lo rechaza y acepta texto normal', (field, schema) => {
    const wrap = (value: string) => (field === 'exercisePref.aliases' ? [value] : value);
    expect(schema.safeParse(wrap(BAD)).success).toBe(false);
    expect(schema.safeParse(wrap('Remo 🦬 búfalo\nñ')).success).toBe(true);
  });
});

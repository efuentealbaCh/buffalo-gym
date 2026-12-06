import { describe, expect, it } from 'vitest';
import {
  customExerciseDataSchema,
  exercisePrefDataSchema,
  routineDataSchema,
  userSettingsDataSchema,
  workoutDataSchema,
  workoutExerciseDataSchema,
  workoutSetDataSchema,
} from './entities.ts';
import { ID_1, ID_2, ID_3, NOW } from './fixtures.ts';

describe('customExercise', () => {
  const ok = {
    id: ID_1,
    name: 'Press landmine',
    bodyPart: 'shoulders',
    primaryMuscle: 'front_delts',
    secondaryMuscles: ['triceps'],
    equipment: ['landmine'],
    trackingType: 'weight_reps',
  };

  it('acepta un ejercicio propio y exige equipamiento', () => {
    expect(customExerciseDataSchema.safeParse(ok).success).toBe(true);
    expect(customExerciseDataSchema.safeParse({ ...ok, equipment: [] }).success).toBe(false);
    expect(customExerciseDataSchema.safeParse({ ...ok, name: '' }).success).toBe(false);
    expect(customExerciseDataSchema.safeParse({ ...ok, name: 'x'.repeat(81) }).success).toBe(false);
    expect(customExerciseDataSchema.safeParse({ ...ok, primaryMuscle: 'nope' }).success).toBe(false);
  });

  it('secondaryMuscles es opcional y queda vacío', () => {
    const { secondaryMuscles: _omitted, ...rest } = ok;
    expect(customExerciseDataSchema.parse(rest).secondaryMuscles).toEqual([]);
  });
});

describe('exercisePref', () => {
  const ok = { exerciseId: ID_1, exerciseSource: 'catalog', favorite: true, note: 'Asiento en 4', aliases: ['banca'] };

  it('favorito, nota (hasta 4000) y alias (hasta 10)', () => {
    expect(exercisePrefDataSchema.safeParse(ok).success).toBe(true);
    expect(exercisePrefDataSchema.parse({ exerciseId: ID_1, exerciseSource: 'custom' })).toMatchObject({
      favorite: false,
      note: null,
      aliases: [],
    });
    expect(exercisePrefDataSchema.safeParse({ ...ok, note: 'x'.repeat(4000) }).success).toBe(true);
    expect(exercisePrefDataSchema.safeParse({ ...ok, note: 'x'.repeat(4001) }).success).toBe(false);
    expect(exercisePrefDataSchema.safeParse({ ...ok, aliases: Array.from({ length: 11 }, (_, i) => `a${i}`) }).success).toBe(false);
    expect(exercisePrefDataSchema.safeParse({ ...ok, exerciseSource: 'otro' }).success).toBe(false);
  });
});

describe('userSettings', () => {
  const ok = { weightUnit: 'kg', theme: 'dark', equipment: ['barbell'], myGymEnabled: true };

  it('el tema admite dark, light y system', () => {
    for (const theme of ['dark', 'light', 'system']) {
      expect(userSettingsDataSchema.safeParse({ ...ok, theme }).success).toBe(true);
    }
    expect(userSettingsDataSchema.safeParse({ ...ok, theme: 'blue' }).success).toBe(false);
  });

  it('unidad kg o lb, equipamiento de la taxonomía y valores por defecto', () => {
    expect(userSettingsDataSchema.safeParse({ ...ok, weightUnit: 'st' }).success).toBe(false);
    expect(userSettingsDataSchema.safeParse({ ...ok, equipment: ['banco'] }).success).toBe(false);
    expect(userSettingsDataSchema.parse({})).toEqual({ weightUnit: 'kg', theme: 'dark', equipment: [], myGymEnabled: false });
  });
});

describe('routine', () => {
  const item = { exerciseId: ID_1, exerciseSource: 'catalog', target: { sets: 4, reps: 8 }, restS: 90 };
  const ok = { id: ID_1, name: 'Empuje', notes: null, position: 0, items: [item] };

  it('nombre de 1 a 60 y hasta 50 ejercicios', () => {
    expect(routineDataSchema.safeParse(ok).success).toBe(true);
    expect(routineDataSchema.safeParse({ ...ok, name: '' }).success).toBe(false);
    expect(routineDataSchema.safeParse({ ...ok, name: 'x'.repeat(61) }).success).toBe(false);
    expect(routineDataSchema.safeParse({ ...ok, items: Array.from({ length: 50 }, () => item) }).success).toBe(true);
    expect(routineDataSchema.safeParse({ ...ok, items: Array.from({ length: 51 }, () => item) }).success).toBe(false);
  });

  it('valida cada ejercicio de la rutina', () => {
    expect(routineDataSchema.safeParse({ ...ok, items: [{ ...item, restS: 901 }] }).success).toBe(false);
    expect(routineDataSchema.safeParse({ ...ok, items: [{ ...item, exerciseId: 'x' }] }).success).toBe(false);
    expect(routineDataSchema.safeParse({ ...ok, items: [{ exerciseId: ID_1, exerciseSource: 'custom' }] }).success).toBe(true);
    expect(routineDataSchema.safeParse({ ...ok, position: -1 }).success).toBe(false);
  });
});

describe('workout', () => {
  const ok = { id: ID_1, routineId: ID_2, routineName: 'Empuje', startedAt: NOW, endedAt: null, status: 'active', notes: null };

  it('sesión activa sin fin y terminada con fin', () => {
    expect(workoutDataSchema.safeParse(ok).success).toBe(true);
    expect(workoutDataSchema.safeParse({ ...ok, status: 'finished', endedAt: '2026-12-06T22:00:00.000Z' }).success).toBe(true);
  });

  it('terminada exige fin y el fin no puede ser anterior al inicio', () => {
    expect(workoutDataSchema.safeParse({ ...ok, status: 'finished' }).success).toBe(false);
    expect(workoutDataSchema.safeParse({ ...ok, status: 'finished', endedAt: '2026-12-06T20:00:00.000Z' }).success).toBe(false);
    expect(workoutDataSchema.safeParse({ ...ok, routineName: 'x'.repeat(61) }).success).toBe(false);
    expect(workoutDataSchema.safeParse({ ...ok, routineId: null, routineName: null }).success).toBe(true);
  });
});

describe('workoutExercise', () => {
  const ok = {
    id: ID_1,
    workoutId: ID_2,
    position: 0,
    exerciseId: ID_3,
    exerciseSource: 'catalog',
    exerciseName: 'Press de banca con barra',
    trackingType: 'weight_reps',
    restS: 90,
    target: { sets: 4, reps: 8 },
  };

  it('posición 0..99, descanso 0..900 y copia del nombre', () => {
    expect(workoutExerciseDataSchema.safeParse(ok).success).toBe(true);
    expect(workoutExerciseDataSchema.safeParse({ ...ok, position: 100 }).success).toBe(false);
    expect(workoutExerciseDataSchema.safeParse({ ...ok, position: 99 }).success).toBe(true);
    expect(workoutExerciseDataSchema.safeParse({ ...ok, restS: 901 }).success).toBe(false);
    expect(workoutExerciseDataSchema.safeParse({ ...ok, restS: null, target: null }).success).toBe(true);
    expect(workoutExerciseDataSchema.safeParse({ ...ok, exerciseName: '' }).success).toBe(false);
    expect(workoutExerciseDataSchema.safeParse({ ...ok, trackingType: 'x' }).success).toBe(false);
  });
});

describe('workoutSet', () => {
  const ok = {
    id: ID_1,
    workoutExerciseId: ID_2,
    position: 0,
    isWarmup: false,
    weight: { amount: 60, unit: 'kg' },
    reps: 8,
    durationS: null,
    distanceM: null,
    doneAt: NOW,
  };

  it('acepta una serie con peso, reps y hecha', () => {
    expect(workoutSetDataSchema.safeParse(ok).success).toBe(true);
    expect(workoutSetDataSchema.safeParse({ ...ok, weight: null }).success).toBe(true);
  });

  it('peso: unidad, decimales, positivo y tope (CA-66)', () => {
    expect(workoutSetDataSchema.safeParse({ ...ok, weight: { amount: 135.5, unit: 'lb' } }).success).toBe(true);
    expect(workoutSetDataSchema.safeParse({ ...ok, weight: { amount: 135.55, unit: 'lb' } }).success).toBe(false);
    expect(workoutSetDataSchema.safeParse({ ...ok, weight: { amount: 62.25, unit: 'kg' } }).success).toBe(true);
    expect(workoutSetDataSchema.safeParse({ ...ok, weight: { amount: 62.255, unit: 'kg' } }).success).toBe(false);
    expect(workoutSetDataSchema.safeParse({ ...ok, weight: { amount: 0, unit: 'kg' } }).success).toBe(false);
    expect(workoutSetDataSchema.safeParse({ ...ok, weight: { amount: -5, unit: 'kg' } }).success).toBe(false);
    expect(workoutSetDataSchema.safeParse({ ...ok, weight: { amount: 1000, unit: 'kg' } }).success).toBe(true);
    expect(workoutSetDataSchema.safeParse({ ...ok, weight: { amount: 1000.01, unit: 'kg' } }).success).toBe(false);
    expect(workoutSetDataSchema.safeParse({ ...ok, weight: { amount: 2204.7, unit: 'lb' } }).success).toBe(false);
    expect(workoutSetDataSchema.safeParse({ ...ok, weight: { amount: 60, unit: 'st' } }).success).toBe(false);
    expect(workoutSetDataSchema.safeParse({ ...ok, weight: { amount: 100 } }).success).toBe(false);
  });

  it('rechaza un peso calculado por el cliente en kg (solo {amount, unit})', () => {
    expect(workoutSetDataSchema.parse({ ...ok, weightKg: 60 })).not.toHaveProperty('weightKg');
  });

  it('límites de reps, duración, distancia y posición', () => {
    expect(workoutSetDataSchema.safeParse({ ...ok, reps: 1001 }).success).toBe(false);
    expect(workoutSetDataSchema.safeParse({ ...ok, reps: -1 }).success).toBe(false);
    expect(workoutSetDataSchema.safeParse({ ...ok, reps: 1.5 }).success).toBe(false);
    expect(workoutSetDataSchema.safeParse({ ...ok, durationS: 86401 }).success).toBe(false);
    expect(workoutSetDataSchema.safeParse({ ...ok, durationS: 86400 }).success).toBe(true);
    expect(workoutSetDataSchema.safeParse({ ...ok, distanceM: 1_000_000.01 }).success).toBe(false);
    expect(workoutSetDataSchema.safeParse({ ...ok, distanceM: 1500.55 }).success).toBe(true);
    expect(workoutSetDataSchema.safeParse({ ...ok, distanceM: 1500.555 }).success).toBe(false);
    expect(workoutSetDataSchema.safeParse({ ...ok, position: 100 }).success).toBe(false);
  });
});

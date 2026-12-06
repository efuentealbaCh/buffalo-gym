import { describe, expect, it } from 'vitest';
import { coverageByBodyPart, englishOnlyWarnings, findSuspects, type ExerciseView } from './analysis.ts';
import { candidate } from './fixtures.ts';

describe('findSuspects (informe de revision)', () => {
  it('marca como tiempo o distancia: cardio, equipamiento ninguno y palabras clave', () => {
    const list = [
      candidate({ row: 2, sourceKey: 'a', name: 'Carrera en cinta', bodyPart: 'cardio', equipment: ['treadmill'] }),
      candidate({ row: 3, sourceKey: 'b', name: 'Respiracion', equipment: ['none'] }),
      candidate({ row: 4, sourceKey: 'c', name: 'Plancha frontal', equipment: ['bodyweight'] }),
      candidate({ row: 5, sourceKey: 'd', name: 'Estiramiento de Cuádriceps', equipment: ['bodyweight'] }),
      candidate({ row: 6, sourceKey: 'e', name: 'Paseo del granjero', equipment: ['dumbbell'] }),
      candidate({ row: 7, sourceKey: 'f', name: 'Gato-vaca', equipment: ['bodyweight'] }),
    ];
    const { timeOrDistance } = findSuspects(list);
    expect(timeOrDistance.map((s) => s.row)).toEqual([2, 3, 4, 5, 6, 7]);
    expect(timeOrDistance[0]?.reasons).toEqual(['parte del cuerpo cardio']);
    expect(timeOrDistance[1]?.reasons).toEqual(['equipamiento ninguno']);
    expect(timeOrDistance[2]?.reasons).toEqual(['el nombre contiene "plancha"']);
  });
  it('marca como solo reps el que usa unicamente peso corporal, sin repetirlo si ya es de tiempo', () => {
    const list = [
      candidate({ row: 2, sourceKey: 'a', name: 'Flexiones', equipment: ['bodyweight'] }),
      candidate({ row: 3, sourceKey: 'b', name: 'Plancha', equipment: ['bodyweight'] }),
      candidate({ row: 4, sourceKey: 'c', name: 'Dominadas', equipment: ['bodyweight', 'pullup_bar'] }),
    ];
    const s = findSuspects(list);
    expect(s.repsOnly.map((x) => x.row)).toEqual([2]);
    expect(s.timeOrDistance.map((x) => x.row)).toEqual([3]);
  });
  it('no marca lo que ya tiene tipo de registro en overrides.csv', () => {
    const list = [candidate({ name: 'Plancha', equipment: ['bodyweight'], trackingType: 'time', trackingFromOverride: true })];
    expect(findSuspects(list)).toEqual({ timeOrDistance: [], repsOnly: [] });
  });
});

describe('coverageByBodyPart (CAT-04)', () => {
  const view = (bodyPart: ExerciseView['bodyPart'], equipment: ExerciseView['equipment']): ExerciseView => ({
    name: 'x', nameEn: 'y', bodyPart, equipment,
  });
  it('lista por grupo lo que falta: peso corporal y mancuernas', () => {
    const rows = coverageByBodyPart([view('chest', ['bodyweight']), view('chest', ['dumbbell']), view('legs', ['dumbbell'])]);
    const chest = rows.find((r) => r.bodyPart === 'chest');
    const legs = rows.find((r) => r.bodyPart === 'legs');
    const abs = rows.find((r) => r.bodyPart === 'abs');
    expect(chest).toMatchObject({ total: 2, missing: [] });
    expect(legs).toMatchObject({ total: 1, missing: ['bodyweight'] });
    expect(abs).toMatchObject({ total: 0, missing: ['bodyweight', 'dumbbell'] });
    expect(rows).toHaveLength(8);
  });
});

describe('englishOnlyWarnings (CAT-05)', () => {
  it('avisa cuando el nombre en espanol es igual al nombre en ingles (sin tildes ni mayusculas)', () => {
    const list: ExerciseView[] = [
      { row: 2, name: 'Face pull', nameEn: 'Face pull', bodyPart: 'back', equipment: ['cable'] },
      { row: 3, name: 'Muscle-up', nameEn: 'muscle-up', bodyPart: 'back', equipment: ['rings'] },
      { row: 4, name: 'Remo con barra', nameEn: 'Barbell row', bodyPart: 'back', equipment: ['barbell'] },
    ];
    expect(englishOnlyWarnings(list).map((w) => w.row)).toEqual([2, 3]);
  });
});

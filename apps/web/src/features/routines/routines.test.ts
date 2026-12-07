import type { RoutineData } from '@app/shared';
import { describe, expect, it } from 'vitest';
import { defaultItem, duplicateRoutine, estimateMinutes, moveItem, nextRoutine, summarizeRoutine, validateRoutine } from './routines.ts';

const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const item = (n: number, sets?: number, restS?: number | null) => ({
  exerciseId: uid(n),
  exerciseSource: 'catalog' as const,
  target: sets === undefined ? null : { sets, reps: 8 },
  restS: restS ?? null,
});
const routine = (n: number, over: Partial<RoutineData> = {}): RoutineData => ({
  id: uid(n),
  name: `Rutina ${n}`,
  notes: null,
  position: n,
  items: [item(100, 3, 90)],
  ...over,
});

describe('moveItem (CA-16: reordenar)', () => {
  it('mueve un ejercicio y conserva el resto del orden', () => {
    const items = [item(1), item(2), item(3)];
    expect(moveItem(items, 0, 2).map((i) => i.exerciseId)).toEqual([uid(2), uid(3), uid(1)]);
    expect(moveItem(items, 2, 1).map((i) => i.exerciseId)).toEqual([uid(1), uid(3), uid(2)]);
  });

  it('fuera de rango no cambia nada y no muta la lista original', () => {
    const items = [item(1), item(2)];
    expect(moveItem(items, 0, -1)).toEqual(items);
    expect(moveItem(items, 0, 2)).toEqual(items);
    expect(items.map((i) => i.exerciseId)).toEqual([uid(1), uid(2)]);
  });
});

describe('validateRoutine', () => {
  it('exige nombre y al menos un ejercicio', () => {
    expect(validateRoutine({ name: '  ', items: [] }, { count: 0, max: 100 })).toEqual({ name: true, exercises: true });
    expect(validateRoutine({ name: 'Ok', items: [item(1)] }, { count: 0, max: 100 })).toEqual({});
  });

  it('con el tope de rutinas alcanzado no deja crear otra', () => {
    expect(validateRoutine({ name: 'Ok', items: [item(1)] }, { count: 100, max: 100, creating: true })).toEqual({ limit: true });
    expect(validateRoutine({ name: 'Ok', items: [item(1)] }, { count: 100, max: 100 })).toEqual({});
  });
});

describe('resumen y estimación', () => {
  it('cuenta ejercicios y series (sin objetivo cuenta 3)', () => {
    expect(summarizeRoutine(routine(1, { items: [item(1, 4, 60), item(2)] }))).toMatchObject({ exercises: 2, sets: 7 });
  });
  it('estima minutos por series y descanso', () => {
    expect(estimateMinutes(routine(1, { items: [item(1, 3, 90)] }))).toBe(7); // 3 × (45 s + 90 s) = 405 s = 6,75 min, redondeado hacia arriba
  });
});

describe('duplicateRoutine', () => {
  it('copia con nombre nuevo, id nuevo y la posición al final; el nombre respeta el máximo de 60', () => {
    const copy = duplicateRoutine(routine(1, { name: 'x'.repeat(58) }), uid(9), 5, ' (copia)');
    expect(copy).toMatchObject({ id: uid(9), position: 5 });
    expect(copy.name).toHaveLength(60);
    expect(copy.name.endsWith(' (copia)')).toBe(true);
    expect(copy.items).toEqual(routine(1).items);
  });
});

describe('nextRoutine (Hoy propone la siguiente)', () => {
  const routines = [routine(1, { position: 0 }), routine(2, { position: 1 }), routine(3, { position: 2 })];
  it('sin sesiones propone la primera', () => {
    expect(nextRoutine(routines, [])?.id).toBe(uid(1));
  });
  it('propone la que sigue a la última usada y vuelve al principio', () => {
    expect(nextRoutine(routines, [{ routineId: uid(1), startedAt: '2026-12-01T10:00:00.000Z' }])?.id).toBe(uid(2));
    expect(nextRoutine(routines, [{ routineId: uid(3), startedAt: '2026-12-02T10:00:00.000Z' }, { routineId: uid(1), startedAt: '2026-12-01T10:00:00.000Z' }])?.id).toBe(uid(1));
  });
  it('si la última usada ya no existe, propone la primera; sin rutinas, nada', () => {
    expect(nextRoutine(routines, [{ routineId: uid(99), startedAt: '2026-12-01T10:00:00.000Z' }])?.id).toBe(uid(1));
    expect(nextRoutine([], [])).toBeNull();
  });
});

describe('defaultItem', () => {
  it('propone series y repeticiones, tiempo o distancia según el tipo de registro, con descanso', () => {
    const ex = (trackingType: 'weight_reps' | 'reps' | 'time' | 'distance_time') => defaultItem({ id: uid(7), source: 'custom', trackingType });
    expect(ex('weight_reps')).toEqual({ exerciseId: uid(7), exerciseSource: 'custom', target: { sets: 3, reps: 10 }, restS: 90 });
    expect(ex('time').target).toEqual({ sets: 3, durationS: 30 });
    expect(ex('distance_time').target).toEqual({ sets: 1, durationS: 1200 });
  });
});

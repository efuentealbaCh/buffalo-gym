import { describe, expect, it } from 'vitest';
import { findLastTime, type LastTimeEntry, type LastTimeSet } from './last-time.ts';

function s(position: number, extra: Partial<LastTimeSet> = {}): LastTimeSet {
  return {
    position,
    isWarmup: false,
    weight: { amount: 60, unit: 'kg' },
    reps: 8,
    durationS: null,
    distanceM: null,
    doneAt: '2026-12-01T10:00:00.000Z',
    ...extra,
  };
}
function entry(workoutId: string, startedAt: string, sets: LastTimeSet[], extra: Partial<LastTimeEntry> = {}): LastTimeEntry {
  return { workoutId, workoutStatus: 'finished', startedAt, exerciseId: 'ex-1', sets, ...extra };
}

describe('findLastTime', () => {
  it('devuelve las series hechas de la sesión terminada más reciente, por posición', () => {
    const result = findLastTime('ex-1', [
      entry('w1', '2026-11-01T10:00:00.000Z', [s(0, { reps: 5 })]),
      entry('w2', '2026-11-20T10:00:00.000Z', [s(1, { reps: 7 }), s(0, { reps: 9 })]),
    ]);
    expect(result?.workoutId).toBe('w2');
    expect(result?.sets.map((x) => x.reps)).toEqual([9, 7]);
  });

  it('ignora otros ejercicios', () => {
    expect(findLastTime('ex-2', [entry('w1', '2026-11-01T10:00:00.000Z', [s(0)])])).toBeNull();
  });

  it('ignora sesiones activas y la sesión excluida (la actual)', () => {
    const entries = [
      entry('w1', '2026-11-01T10:00:00.000Z', [s(0, { reps: 5 })]),
      entry('w2', '2026-11-20T10:00:00.000Z', [s(0, { reps: 9 })], { workoutStatus: 'active' }),
      entry('w3', '2026-11-25T10:00:00.000Z', [s(0, { reps: 11 })]),
    ];
    expect(findLastTime('ex-1', entries)?.workoutId).toBe('w3');
    expect(findLastTime('ex-1', entries, { excludeWorkoutId: 'w3' })?.workoutId).toBe('w1');
  });

  it('descarta las series no hechas y salta sesiones sin series hechas', () => {
    const entries = [
      entry('w1', '2026-11-01T10:00:00.000Z', [s(0, { reps: 5 })]),
      entry('w2', '2026-11-20T10:00:00.000Z', [s(0, { doneAt: null })]),
    ];
    expect(findLastTime('ex-1', entries)?.workoutId).toBe('w1');
  });

  it('una sesión solo con calentamientos no cuenta; los calentamientos de una sesión válida se conservan marcados', () => {
    const entries = [
      entry('w1', '2026-11-01T10:00:00.000Z', [s(0, { isWarmup: true }), s(1, { reps: 6 })]),
      entry('w2', '2026-11-20T10:00:00.000Z', [s(0, { isWarmup: true })]),
    ];
    const result = findLastTime('ex-1', entries);
    expect(result?.workoutId).toBe('w1');
    expect(result?.sets.map((x) => x.isWarmup)).toEqual([true, false]);
  });

  it('compara fechas como instantes, no como texto', () => {
    const entries = [
      entry('w1', '2026-11-20T23:00:00.000-03:00', [s(0)]), // = 21-nov 02:00Z
      entry('w2', '2026-11-21T01:00:00.000Z', [s(0)]),
    ];
    expect(findLastTime('ex-1', entries)?.workoutId).toBe('w1');
  });

  it('sin historial devuelve null', () => {
    expect(findLastTime('ex-1', [])).toBeNull();
  });

  it('conserva el peso tal como se ingresó (sin conversión, CA-64)', () => {
    const result = findLastTime('ex-1', [entry('w1', '2026-11-01T10:00:00.000Z', [s(0, { weight: { amount: 135, unit: 'lb' } })])]);
    expect(result?.sets[0]?.weight).toEqual({ amount: 135, unit: 'lb' });
  });
});

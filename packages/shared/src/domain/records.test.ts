import { describe, expect, it } from 'vitest';
import { detectRecord, summarizeRecords, type RecordSetInput } from './records.ts';

const DONE = '2026-12-01T10:00:00.000Z';
function set(partial: Partial<RecordSetInput>): RecordSetInput {
  return { isWarmup: false, doneAt: DONE, weight: null, reps: null, durationS: null, distanceM: null, ...partial };
}
const kg = (amount: number, reps: number, extra: Partial<RecordSetInput> = {}) =>
  set({ weight: { amount, unit: 'kg' }, reps, ...extra });
const lb = (amount: number, reps: number, extra: Partial<RecordSetInput> = {}) =>
  set({ weight: { amount, unit: 'lb' }, reps, ...extra });

describe('summarizeRecords: peso y reps (CA-34)', () => {
  it('sin series válidas devuelve un resumen vacío', () => {
    expect(summarizeRecords('weight_reps', [])).toEqual({});
  });

  it('el mayor peso y las reps más altas por peso, de mayor a menor peso', () => {
    const summary = summarizeRecords('weight_reps', [kg(60, 10), kg(80, 5), kg(80, 6), kg(100, 1), kg(60, 12)]);
    expect(summary.bestWeight).toEqual({ weight: { amount: 100, unit: 'kg' }, reps: 1 });
    expect(summary.repsByWeight).toEqual([
      { weight: { amount: 100, unit: 'kg' }, reps: 1 },
      { weight: { amount: 80, unit: 'kg' }, reps: 6 },
      { weight: { amount: 60, unit: 'kg' }, reps: 12 },
    ]);
  });

  it('con el mismo peso máximo, el mejor tiene más reps', () => {
    const summary = summarizeRecords('weight_reps', [kg(100, 3), kg(100, 5), kg(90, 8)]);
    expect(summary.bestWeight).toEqual({ weight: { amount: 100, unit: 'kg' }, reps: 5 });
  });

  it('excluye calentamientos (CA-34, CA-52)', () => {
    const summary = summarizeRecords('weight_reps', [kg(140, 3, { isWarmup: true }), kg(100, 5)]);
    expect(summary.bestWeight?.weight).toEqual({ amount: 100, unit: 'kg' });
    expect(summary.repsByWeight).toHaveLength(1);
  });

  it('excluye series no hechas, sin peso o con 0 reps', () => {
    const summary = summarizeRecords('weight_reps', [
      kg(200, 1, { doneAt: null }),
      set({ reps: 10 }),
      kg(150, 0),
      kg(100, 5),
    ]);
    expect(summary.repsByWeight).toEqual([{ weight: { amount: 100, unit: 'kg' }, reps: 5 }]);
  });

  it('solo calentamientos o nada hecho deja el resumen vacío', () => {
    expect(summarizeRecords('weight_reps', [kg(50, 10, { isWarmup: true })])).toEqual({});
  });

  it('limita repsByWeight a 10 pesos (los más altos)', () => {
    const sets = Array.from({ length: 12 }, (_, i) => kg(20 + i * 5, 5));
    const summary = summarizeRecords('weight_reps', sets);
    expect(summary.repsByWeight).toHaveLength(10);
    expect(summary.repsByWeight?.[0]?.weight.amount).toBe(75);
    expect(summary.repsByWeight?.[9]?.weight.amount).toBe(30);
  });

  it('compara en nanoKg, no en el número tecleado: 220,5 lb supera a 100 kg (CA-63)', () => {
    const summary = summarizeRecords('weight_reps', [kg(100, 5), lb(220.5, 3)]);
    expect(summary.bestWeight).toEqual({ weight: { amount: 220.5, unit: 'lb' }, reps: 3 });
    expect(summary.repsByWeight).toHaveLength(2);
  });

  it('220,4 lb no supera a 100 kg aunque 220,4 > 100 como número', () => {
    const summary = summarizeRecords('weight_reps', [kg(100, 5), lb(220.4, 9)]);
    expect(summary.bestWeight).toEqual({ weight: { amount: 100, unit: 'kg' }, reps: 5 });
  });

  it('no incluye campos de otros tipos', () => {
    const summary = summarizeRecords('weight_reps', [kg(100, 5)]);
    expect(summary).not.toHaveProperty('bestReps');
    expect(summary).not.toHaveProperty('bestDurationS');
    expect(summary).not.toHaveProperty('bestDistanceM');
  });
});

describe('summarizeRecords: otros tipos de registro', () => {
  it('reps: las repeticiones más altas', () => {
    expect(summarizeRecords('reps', [set({ reps: 12 }), set({ reps: 20 }), set({ reps: 25, isWarmup: true })])).toEqual({
      bestReps: 20,
    });
  });

  it('time: la mayor duración', () => {
    expect(summarizeRecords('time', [set({ durationS: 30 }), set({ durationS: 90 }), set({ durationS: 0 })])).toEqual({
      bestDurationS: 90,
    });
  });

  it('distance_time: la mayor distancia y la mayor duración', () => {
    expect(
      summarizeRecords('distance_time', [
        set({ distanceM: 1000, durationS: 400 }),
        set({ distanceM: 5000, durationS: 1800 }),
      ]),
    ).toEqual({ bestDistanceM: 5000, bestDurationS: 1800 });
  });
});

describe('detectRecord (CA-35)', () => {
  it('la primera serie de un ejercicio no supera ningún récord', () => {
    expect(detectRecord('weight_reps', [], kg(100, 5))).toBeNull();
  });

  it('más peso que todo lo anterior es récord de peso', () => {
    expect(detectRecord('weight_reps', [kg(100, 5), kg(80, 8)], kg(102.5, 1))).toBe('weight');
  });

  it('más reps con un peso ya usado es récord de reps por peso', () => {
    expect(detectRecord('weight_reps', [kg(100, 5), kg(80, 8)], kg(80, 9))).toBe('reps_at_weight');
  });

  it('igualar no es superar', () => {
    expect(detectRecord('weight_reps', [kg(100, 5)], kg(100, 5))).toBeNull();
    expect(detectRecord('weight_reps', [kg(100, 5)], kg(100, 4))).toBeNull();
  });

  it('un peso menor y nuevo no es récord', () => {
    expect(detectRecord('weight_reps', [kg(100, 5)], kg(60, 30))).toBeNull();
  });

  it('un calentamiento o una serie no hecha nunca es récord', () => {
    expect(detectRecord('weight_reps', [kg(100, 5)], kg(200, 5, { isWarmup: true }))).toBeNull();
    expect(detectRecord('weight_reps', [kg(100, 5)], kg(200, 5, { doneAt: null }))).toBeNull();
  });

  it('ignora calentamientos previos al decidir', () => {
    expect(detectRecord('weight_reps', [kg(100, 5), kg(300, 1, { isWarmup: true })], kg(105, 1))).toBe('weight');
  });

  it('la conversión no crea ni quita récords (CA-63)', () => {
    expect(detectRecord('weight_reps', [kg(100, 5)], lb(220.4, 5))).toBeNull();
    expect(detectRecord('weight_reps', [kg(100, 5)], lb(220.5, 5))).toBe('weight');
    // la misma serie de 100 kg sigue siendo récord al verla en lb: el previo en lb no lo supera
    expect(detectRecord('weight_reps', [lb(220.4, 5)], kg(100, 1))).toBe('weight');
  });

  it('reps, tiempo y distancia', () => {
    expect(detectRecord('reps', [set({ reps: 10 })], set({ reps: 11 }))).toBe('reps');
    expect(detectRecord('reps', [set({ reps: 10 })], set({ reps: 10 }))).toBeNull();
    expect(detectRecord('time', [set({ durationS: 60 })], set({ durationS: 61 }))).toBe('duration');
    expect(detectRecord('distance_time', [set({ distanceM: 1000 })], set({ distanceM: 1000.5 }))).toBe('distance');
    expect(detectRecord('distance_time', [set({ distanceM: 1000 })], set({ distanceM: 900, durationS: 999 }))).toBeNull();
  });
});

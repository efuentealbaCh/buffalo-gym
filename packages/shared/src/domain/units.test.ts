import { describe, expect, it } from 'vitest';
import {
  formatExactKg,
  formatWeight,
  isValidWeight,
  MAX_WEIGHT,
  parseWeightInput,
  PLATES,
  WEIGHT_STEPS,
  toNanoKg,
} from './units.ts';

describe('toNanoKg', () => {
  it('kg: centésimas por 10.000.000', () => {
    expect(toNanoKg({ amount: 100, unit: 'kg' })).toBe(100_000_000_000);
    expect(toNanoKg({ amount: 1.25, unit: 'kg' })).toBe(1_250_000_000);
    expect(toNanoKg({ amount: 0.01, unit: 'kg' })).toBe(10_000_000);
  });

  it('lb: décimas por 45.359.237', () => {
    expect(toNanoKg({ amount: 135, unit: 'lb' })).toBe(61_234_969_950);
    expect(toNanoKg({ amount: 0.1, unit: 'lb' })).toBe(45_359_237);
  });

  it('es exacto donde el flotante falla (1,15 × 100 no es entero)', () => {
    expect(toNanoKg({ amount: 1.15, unit: 'kg' })).toBe(1_150_000_000);
    expect(toNanoKg({ amount: 0.3, unit: 'lb' })).toBe(3 * 45_359_237);
  });

  it('el máximo (1.000 kg) es 10^12 y entero seguro', () => {
    const n = toNanoKg({ amount: 1000, unit: 'kg' });
    expect(n).toBe(1_000_000_000_000);
    expect(Number.isSafeInteger(n)).toBe(true);
    expect(Number.isSafeInteger(toNanoKg({ amount: 2204.6, unit: 'lb' }))).toBe(true);
  });

  it('rechaza más decimales de los permitidos', () => {
    expect(() => toNanoKg({ amount: 1.005, unit: 'kg' })).toThrow(RangeError);
    expect(() => toNanoKg({ amount: 135.05, unit: 'lb' })).toThrow(RangeError);
  });

  it('220,5 lb pesa más que 100 kg y 220,4 lb menos (CA-63)', () => {
    const kg100 = toNanoKg({ amount: 100, unit: 'kg' });
    expect(toNanoKg({ amount: 220.5, unit: 'lb' })).toBeGreaterThan(kg100);
    expect(toNanoKg({ amount: 220.4, unit: 'lb' })).toBeLessThan(kg100);
  });
});

describe('formatWeight (ejemplos de ADR 0010)', () => {
  const nano = (amount: number, unit: 'kg' | 'lb') => toNanoKg({ amount, unit });

  it('CA-61: 100 kg se ve 100 kg y 220,5 lb', () => {
    expect(formatWeight(nano(100, 'kg'), 'kg')).toBe('100');
    expect(formatWeight(nano(100, 'kg'), 'lb')).toBe('220,5');
  });

  it('CA-62: 135 lb se ve 135 lb y 61,23 kg', () => {
    expect(formatWeight(nano(135, 'lb'), 'lb')).toBe('135');
    expect(formatWeight(nano(135, 'lb'), 'kg')).toBe('61,23');
  });

  it('CA-64: 60 kg se ve 132,3 lb y vuelve a 60 kg', () => {
    expect(formatWeight(nano(60, 'kg'), 'lb')).toBe('132,3');
    expect(formatWeight(nano(60, 'kg'), 'kg')).toBe('60');
  });

  it('usa coma decimal y recorta ceros finales', () => {
    expect(formatWeight(nano(62.5, 'kg'), 'kg')).toBe('62,5');
    expect(formatWeight(nano(1.25, 'kg'), 'kg')).toBe('1,25');
  });

  it('redondea 0,5 hacia arriba en kg (centésimas)', () => {
    // 0,005 kg = 5.000.000 nanokg: justo en el medio
    expect(formatWeight(5_000_000, 'kg')).toBe('0,01');
    expect(formatWeight(4_999_999, 'kg')).toBe('0');
    expect(formatWeight(15_000_000, 'kg')).toBe('0,02');
  });

  it('redondea 0,5 hacia arriba en lb (décimas)', () => {
    // medio = 22.679.618,5: 22.679.618 baja y 22.679.619 sube
    expect(formatWeight(22_679_618, 'lb')).toBe('0');
    expect(formatWeight(22_679_619, 'lb')).toBe('0,1');
  });

  it('formatea 0 y el máximo', () => {
    expect(formatWeight(0, 'kg')).toBe('0');
    expect(formatWeight(1_000_000_000_000, 'kg')).toBe('1000');
    expect(formatWeight(1_000_000_000_000, 'lb')).toBe('2204,6');
  });

  it('no deja deriva al ida y vuelta (kg -> lb mostrado no cambia el guardado)', () => {
    const stored = nano(60, 'kg');
    formatWeight(stored, 'lb');
    expect(stored).toBe(60_000_000_000);
  });
});

describe('formatExactKg', () => {
  it('da el kg exacto como texto decimal con punto', () => {
    expect(formatExactKg(toNanoKg({ amount: 135, unit: 'lb' }))).toBe('61.23496995');
    expect(formatExactKg(toNanoKg({ amount: 100, unit: 'kg' }))).toBe('100');
    expect(formatExactKg(toNanoKg({ amount: 62.5, unit: 'kg' }))).toBe('62.5');
  });
});

describe('parseWeightInput (CA-66)', () => {
  it('acepta coma o punto', () => {
    expect(parseWeightInput('62,5', 'kg')).toEqual({ ok: true, weight: { amount: 62.5, unit: 'kg' } });
    expect(parseWeightInput('62.5', 'kg')).toEqual({ ok: true, weight: { amount: 62.5, unit: 'kg' } });
    expect(parseWeightInput(' 135 ', 'lb')).toEqual({ ok: true, weight: { amount: 135, unit: 'lb' } });
  });

  it('hasta 2 decimales en kg y 1 en lb', () => {
    expect(parseWeightInput('1,25', 'kg').ok).toBe(true);
    expect(parseWeightInput('1,255', 'kg')).toEqual({ ok: false, reason: 'decimals' });
    expect(parseWeightInput('135,5', 'lb').ok).toBe(true);
    expect(parseWeightInput('135,55', 'lb')).toEqual({ ok: false, reason: 'decimals' });
  });

  it('rechaza vacío, no numérico, negativo y cero', () => {
    expect(parseWeightInput('', 'kg')).toEqual({ ok: false, reason: 'empty' });
    expect(parseWeightInput('abc', 'kg')).toEqual({ ok: false, reason: 'invalid' });
    expect(parseWeightInput('1e3', 'kg')).toEqual({ ok: false, reason: 'invalid' });
    expect(parseWeightInput('12,', 'kg')).toEqual({ ok: false, reason: 'invalid' });
    expect(parseWeightInput('-5', 'kg')).toEqual({ ok: false, reason: 'negative' });
    expect(parseWeightInput('0', 'kg')).toEqual({ ok: false, reason: 'zero' });
    expect(parseWeightInput('0,00', 'lb')).toEqual({ ok: false, reason: 'zero' });
  });

  it('tope: 1.000 kg y 2.204,6 lb inclusive; uno más se rechaza', () => {
    expect(parseWeightInput('1000', 'kg').ok).toBe(true);
    expect(parseWeightInput('1000,01', 'kg')).toEqual({ ok: false, reason: 'max' });
    expect(parseWeightInput('2204,6', 'lb').ok).toBe(true);
    expect(parseWeightInput('2204,7', 'lb')).toEqual({ ok: false, reason: 'max' });
  });
});

describe('isValidWeight', () => {
  it('aplica decimales, positivo y tope por unidad', () => {
    expect(isValidWeight({ amount: 100, unit: 'kg' })).toBe(true);
    expect(isValidWeight({ amount: 0, unit: 'kg' })).toBe(false);
    expect(isValidWeight({ amount: -1, unit: 'kg' })).toBe(false);
    expect(isValidWeight({ amount: 1.005, unit: 'kg' })).toBe(false);
    expect(isValidWeight({ amount: 135.05, unit: 'lb' })).toBe(false);
    expect(isValidWeight({ amount: 1000.01, unit: 'kg' })).toBe(false);
    expect(isValidWeight({ amount: Number.NaN, unit: 'kg' })).toBe(false);
    expect(isValidWeight({ amount: 1e-7, unit: 'kg' })).toBe(false);
  });
});

describe('constantes (CA-65)', () => {
  it('pasos y discos por unidad', () => {
    expect(WEIGHT_STEPS.kg).toEqual([1.25, 2.5, 5]);
    expect(WEIGHT_STEPS.lb).toEqual([2.5, 5, 10]);
    expect(PLATES.kg).toEqual([1.25, 2.5, 5, 10, 15, 20, 25]);
    expect(PLATES.lb).toEqual([2.5, 5, 10, 25, 35, 45]);
    expect(MAX_WEIGHT).toEqual({ kg: 1000, lb: 2204.6 });
  });
});

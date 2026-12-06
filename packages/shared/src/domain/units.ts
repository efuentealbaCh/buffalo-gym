/**
 * Unidades de peso (ADR 0010). Único lugar donde se convierte entre kg y lb.
 *
 * El peso canónico es un entero en nanokilogramos (nanoKg): 1 kg = 10^9 nanoKg.
 * - kg: centésimas × 10.000.000.
 * - lb: décimas × 45.359.237 (1 lb = 0,45359237 kg exacto).
 * 1.000 kg = 10^12 nanoKg, bajo 2^53: la aritmética con `number` es exacta.
 * Nunca se usan `toFixed` ni flotantes para pesos.
 */

export type WeightUnit = 'kg' | 'lb';
export interface Weight {
  amount: number;
  unit: WeightUnit;
}

/** Decimales admitidos por unidad (CA-66). */
export const WEIGHT_DECIMALS: Record<WeightUnit, number> = { kg: 2, lb: 1 };
/** Tope por serie, inclusive (CA-66). */
export const MAX_WEIGHT: Record<WeightUnit, number> = { kg: 1000, lb: 2204.6 };
/** Pasos de los botones de ajuste (CA-65). */
export const WEIGHT_STEPS: Record<WeightUnit, readonly number[]> = {
  kg: [1.25, 2.5, 5],
  lb: [2.5, 5, 10],
};
/** Discos de referencia (CA-65). */
export const PLATES: Record<WeightUnit, readonly number[]> = {
  kg: [1.25, 2.5, 5, 10, 15, 20, 25],
  lb: [2.5, 5, 10, 25, 35, 45],
};

const NANO_PER_UNIT_STEP: Record<WeightUnit, number> = {
  kg: 10_000_000, // 0,01 kg
  lb: 45_359_237, // 0,1 lb
};
const SCALE: Record<WeightUnit, number> = { kg: 100, lb: 10 };

/** Cantidad de decimales de un número, o Infinity si no es finito o usa notación científica. */
function decimalPlaces(value: number): number {
  if (!Number.isFinite(value)) return Number.POSITIVE_INFINITY;
  const text = String(value);
  if (text.includes('e') || text.includes('E')) return Number.POSITIVE_INFINITY;
  const dot = text.indexOf('.');
  return dot === -1 ? 0 : text.length - dot - 1;
}

/** Valida decimales, positivo y tope por unidad (el mismo contrato que zod, CA-66). */
export function isValidWeight(weight: Weight): boolean {
  const { amount, unit } = weight;
  if (!Number.isFinite(amount) || amount <= 0) return false;
  if (decimalPlaces(amount) > WEIGHT_DECIMALS[unit]) return false;
  return Math.round(amount * SCALE[unit]) <= Math.round(MAX_WEIGHT[unit] * SCALE[unit]);
}

/** Peso canónico entero en nanoKg. Lanza RangeError si hay más decimales de los permitidos o es negativo. */
export function toNanoKg(weight: Weight): number {
  const { amount, unit } = weight;
  if (!Number.isFinite(amount) || amount < 0 || decimalPlaces(amount) > WEIGHT_DECIMALS[unit]) {
    throw new RangeError(`Peso inválido para ${unit}: ${String(amount)}`);
  }
  return Math.round(amount * SCALE[unit]) * NANO_PER_UNIT_STEP[unit];
}

/** Redondeo al más cercano con 0,5 hacia arriba, solo con enteros. */
function divideRoundHalfUp(numerator: number, denominator: number): number {
  return Math.floor((2 * numerator + denominator) / (2 * denominator));
}

/** Entero escalado a texto con coma decimal, sin ceros finales. */
function formatScaled(value: number, decimals: number, separator: string): string {
  const factor = 10 ** decimals;
  const whole = Math.floor(value / factor);
  const fraction = String(value % factor)
    .padStart(decimals, '0')
    .replace(/0+$/u, '');
  return fraction === '' ? String(whole) : `${String(whole)}${separator}${fraction}`;
}

/** Texto para mostrar: kg hasta 2 decimales, lb hasta 1, coma decimal (NF-05). Sin unidad. */
export function formatWeight(nanoKg: number, unit: WeightUnit): string {
  const scaled = divideRoundHalfUp(nanoKg, NANO_PER_UNIT_STEP[unit]);
  return formatScaled(scaled, WEIGHT_DECIMALS[unit], ',');
}

/** kg exacto como texto decimal con punto (exportación, CA-36). */
export function formatExactKg(nanoKg: number): string {
  return formatScaled(nanoKg, 9, '.');
}

export type WeightParseFailure = 'empty' | 'invalid' | 'negative' | 'zero' | 'decimals' | 'max';
export type WeightParseResult = { ok: true; weight: Weight } | { ok: false; reason: WeightParseFailure };

/** Interpreta lo que teclea la persona: coma o punto decimal (CA-66). */
export function parseWeightInput(text: string, unit: WeightUnit): WeightParseResult {
  const trimmed = text.trim();
  if (trimmed === '') return { ok: false, reason: 'empty' };
  if (/^-\s*\d/u.test(trimmed)) return { ok: false, reason: 'negative' };
  const match = /^(\d+)(?:[.,](\d+))?$/u.exec(trimmed);
  if (!match) return { ok: false, reason: 'invalid' };
  const fraction = match[2] ?? '';
  const significant = fraction.replace(/0+$/u, '');
  if (significant.length > WEIGHT_DECIMALS[unit]) return { ok: false, reason: 'decimals' };
  const amount = Number(significant === '' ? match[1] : `${match[1] ?? '0'}.${significant}`);
  if (amount === 0) return { ok: false, reason: 'zero' };
  const weight: Weight = { amount, unit };
  if (!isValidWeight(weight)) return { ok: false, reason: 'max' };
  return { ok: true, weight };
}

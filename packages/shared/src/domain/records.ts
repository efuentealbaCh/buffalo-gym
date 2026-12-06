/**
 * Récords por ejercicio (CA-34, CA-35, CA-52, CA-63). Función pura: la usan el cliente (sin conexión)
 * y el servidor (comparación, ADR 0009).
 *
 * - Solo cuentan las series hechas (`doneAt`) y que no son calentamientos.
 * - El peso se compara en nanoKg (ADR 0010): cambiar de unidad nunca crea ni quita un récord.
 */
import { z } from 'zod';
import { weightSchema } from '../schemas/common.ts';
import type { TrackingType } from '../taxonomy.ts';
import { toNanoKg, type Weight } from './units.ts';

/** Una serie, con los campos que importan para los récords. */
export interface RecordSetInput {
  isWarmup: boolean;
  doneAt: string | null;
  weight: Weight | null;
  reps: number | null;
  durationS: number | null;
  distanceM: number | null;
}

export interface WeightReps {
  weight: Weight;
  reps: number;
}

/** Resumen de récords que comparte la API (`RecordSummary`, sin fechas: AQ-03). */
export interface RecordSummary {
  bestWeight?: WeightReps;
  /** Hasta 10 pesos distintos, de mayor a menor peso, con las reps más altas de cada uno. */
  repsByWeight?: WeightReps[];
  bestReps?: number;
  bestDurationS?: number;
  bestDistanceM?: number;
}

const weightRepsSchema = z.object({ weight: weightSchema, reps: z.number().int().min(0) });

/** Contrato de `RecordSummary` en las respuestas de comparación; descarta campos desconocidos (p. ej. fechas). */
export const recordSummarySchema = z.object({
  bestWeight: weightRepsSchema.optional(),
  repsByWeight: z.array(weightRepsSchema).max(10).optional(),
  bestReps: z.number().int().min(0).optional(),
  bestDurationS: z.number().int().min(0).optional(),
  bestDistanceM: z.number().min(0).optional(),
});

export type RecordKind = 'weight' | 'reps_at_weight' | 'reps' | 'duration' | 'distance';

/** Cantidad máxima de pesos en `repsByWeight`. */
export const MAX_REPS_BY_WEIGHT = 10;

function isCounted(set: RecordSetInput): boolean {
  return set.doneAt !== null && !set.isWarmup;
}

/** ¿La serie cuenta para récords de este tipo de registro? */
function isValidFor(type: TrackingType, set: RecordSetInput): boolean {
  if (!isCounted(set)) return false;
  switch (type) {
    case 'weight_reps':
      return set.weight !== null && set.reps !== null && set.reps >= 1;
    case 'reps':
      return set.reps !== null && set.reps >= 1;
    case 'time':
      return set.durationS !== null && set.durationS > 0;
    case 'distance_time':
      return set.distanceM !== null && set.distanceM > 0;
  }
}

function max(values: number[]): number | undefined {
  return values.length === 0 ? undefined : values.reduce((a, b) => (b > a ? b : a));
}

/** Mejor serie por peso: el mayor peso y, con el mismo peso, más reps. */
function weightRepsEntries(sets: RecordSetInput[]): Array<WeightReps & { nano: number }> {
  const byWeight = new Map<number, WeightReps & { nano: number }>();
  for (const set of sets) {
    if (set.weight === null || set.reps === null) continue;
    const nano = toNanoKg(set.weight);
    const current = byWeight.get(nano);
    if (!current || set.reps > current.reps) byWeight.set(nano, { nano, weight: set.weight, reps: set.reps });
  }
  return [...byWeight.values()].sort((a, b) => b.nano - a.nano);
}

export function summarizeRecords(type: TrackingType, sets: readonly RecordSetInput[]): RecordSummary {
  const valid = sets.filter((set) => isValidFor(type, set));
  if (valid.length === 0) return {};
  switch (type) {
    case 'weight_reps': {
      const entries = weightRepsEntries(valid);
      const best = entries[0];
      if (!best) return {};
      return {
        bestWeight: { weight: best.weight, reps: best.reps },
        repsByWeight: entries.slice(0, MAX_REPS_BY_WEIGHT).map(({ weight, reps }) => ({ weight, reps })),
      };
    }
    case 'reps': {
      const bestReps = max(valid.map((s) => s.reps ?? 0));
      return bestReps === undefined ? {} : { bestReps };
    }
    case 'time': {
      const bestDurationS = max(valid.map((s) => s.durationS ?? 0));
      return bestDurationS === undefined ? {} : { bestDurationS };
    }
    case 'distance_time': {
      const bestDistanceM = max(valid.map((s) => s.distanceM ?? 0));
      const bestDurationS = max(valid.map((s) => s.durationS ?? 0).filter((d) => d > 0));
      if (bestDistanceM === undefined) return {};
      return bestDurationS === undefined ? { bestDistanceM } : { bestDistanceM, bestDurationS };
    }
  }
}

/**
 * Qué récord supera `candidate` frente a `previous` (sin incluir a la propia serie), o `null`.
 * La primera serie de un ejercicio no supera nada. Igualar no es superar.
 */
export function detectRecord(
  type: TrackingType,
  previous: readonly RecordSetInput[],
  candidate: RecordSetInput,
): RecordKind | null {
  if (!isValidFor(type, candidate)) return null;
  const before = previous.filter((set) => isValidFor(type, set));
  if (before.length === 0) return null;
  switch (type) {
    case 'weight_reps': {
      if (candidate.weight === null || candidate.reps === null) return null;
      const nano = toNanoKg(candidate.weight);
      const nanos = before.map((s) => (s.weight === null ? 0 : toNanoKg(s.weight)));
      if (nano > (max(nanos) ?? 0)) return 'weight';
      const sameWeightReps = before.filter((s, i) => nanos[i] === nano).map((s) => s.reps ?? 0);
      const bestSame = max(sameWeightReps);
      return bestSame !== undefined && candidate.reps > bestSame ? 'reps_at_weight' : null;
    }
    case 'reps':
      return (candidate.reps ?? 0) > (max(before.map((s) => s.reps ?? 0)) ?? 0) ? 'reps' : null;
    case 'time':
      return (candidate.durationS ?? 0) > (max(before.map((s) => s.durationS ?? 0)) ?? 0) ? 'duration' : null;
    case 'distance_time':
      return (candidate.distanceM ?? 0) > (max(before.map((s) => s.distanceM ?? 0)) ?? 0) ? 'distance' : null;
  }
}

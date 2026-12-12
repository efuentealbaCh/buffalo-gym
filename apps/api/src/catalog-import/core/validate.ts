import { bodyPartSchema, equipmentSchema, muscleSchema, normalizeText, techniqueTipsSchema, trackingTypeSchema } from '@app/shared';
import { z } from 'zod';
import type { CatalogCandidate, MapError } from './types.ts';

/** Reglas por fila (CAT-08) con los esquemas de la taxonomia compartida. */
export const catalogExerciseInput = z.object({
  sourceKey: z.string().regex(/^[a-z0-9-]{2,100}$/u),
  name: z.string().min(2).max(80),
  nameEn: z.string().min(1).max(80),
  aliases: z.array(z.string().min(1).max(40)).max(20),
  bodyPart: bodyPartSchema,
  primaryMuscle: muscleSchema,
  secondaryMuscles: z.array(muscleSchema),
  equipment: z.array(equipmentSchema).min(1),
  trackingType: trackingTypeSchema,
  isCore: z.boolean(),
  instructions: z.union([z.tuple([]), techniqueTipsSchema]),
  textReviewed: z.boolean(),
});

/** Nombre de la columna del CSV (o de overrides.csv) que corresponde a cada campo del candidato. */
const COLUMN_BY_FIELD: Record<string, string> = {
  sourceKey: 'nombre_en',
  name: 'nombre',
  nameEn: 'nombre_en',
  aliases: 'alias',
  bodyPart: 'parte_cuerpo',
  primaryMuscle: 'musculo_principal',
  secondaryMuscles: 'musculos_secundarios',
  equipment: 'equipamiento',
  trackingType: 'tipo_registro',
  isCore: 'nucleo',
  instructions: 'tecnica.csv',
  textReviewed: 'revisado',
};

export interface ValidationResult {
  valid: CatalogCandidate[];
  rejected: MapError[];
}

/** Valida cada candidato y busca duplicados de `nombre` y `nombre_en`; el primero gana, los repetidos se rechazan. */
export function validateCandidates(candidates: readonly CatalogCandidate[], file: string): ValidationResult {
  const valid: CatalogCandidate[] = [];
  const rejected: MapError[] = [];
  const seenNames = new Map<string, number>();
  const seenKeys = new Map<string, number>();

  for (const c of candidates) {
    const parsed = catalogExerciseInput.safeParse(c);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const key = String(issue?.path[0] ?? '');
      const field = COLUMN_BY_FIELD[key] ?? key;
      rejected.push({ file, row: c.row, field, message: `valor invalido: ${issue?.message ?? 'no cumple el esquema'}` });
      continue;
    }
    const nameKey = normalizeText(c.name);
    const firstName = seenNames.get(nameKey);
    if (firstName !== undefined) {
      rejected.push({ file, row: c.row, field: 'nombre', value: c.name, message: `nombre repetido (ya esta en la fila ${firstName})` });
      continue;
    }
    const firstKey = seenKeys.get(c.sourceKey);
    if (firstKey !== undefined) {
      rejected.push({ file, row: c.row, field: 'nombre_en', value: c.nameEn, message: `nombre en ingles repetido (ya esta en la fila ${firstKey})` });
      continue;
    }
    seenNames.set(nameKey, c.row);
    seenKeys.set(c.sourceKey, c.row);
    valid.push(c);
  }
  return { valid, rejected };
}

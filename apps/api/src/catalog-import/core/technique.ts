import { techniqueSectionSchema, techniqueTipsSchema } from '@app/shared';
import { yesNo } from './overrides.ts';
import { slugify } from './text.ts';
import type { CatalogCandidate, MapError, RawRecord } from './types.ts';

export const TECHNIQUE_FILE = 'tecnica.csv';
export const TECHNIQUE_HEADER = ['nombre_en', 'posicion_inicial', 'ejecucion', 'errores_comunes', 'respiracion', 'revisado'] as const;
/** Columnas de los consejos, en el orden de la tupla de `instructions` (TECHNIQUE_SECTIONS en shared). */
const TIP_COLUMNS = ['posicion_inicial', 'ejecucion', 'errores_comunes', 'respiracion'] as const;

export interface TechniqueStats {
  rowsRead: number;
  /** Filas `revisado=si` que llegaron a `instructions`. */
  published: number;
  /** Filas `revisado=no` de ejercicios que existen. */
  pendingReview: number;
}

export interface TechniqueResult {
  candidates: CatalogCandidate[];
  rejected: MapError[];
  warnings: MapError[];
  stats: TechniqueStats;
}

type Checked = { tips: [string, string, string, string] } | { problem: Pick<MapError, 'field' | 'value' | 'message'> };

/** Valida los 4 textos contra CA-98: cada seccion y, si todas pasan, el total. */
function checkTips(fields: Record<string, string>): Checked {
  for (const column of TIP_COLUMNS) {
    const value = fields[column] ?? '';
    const parsed = techniqueSectionSchema.safeParse(value);
    if (!parsed.success) {
      return { problem: { field: column, value, message: parsed.error.issues[0]?.message ?? 'no cumple CA-98' } };
    }
  }
  const tips = TIP_COLUMNS.map((c) => fields[c] ?? '');
  const parsed = techniqueTipsSchema.safeParse(tips);
  if (!parsed.success) return { problem: { message: parsed.error.issues[0]?.message ?? 'no cumple CA-98' } };
  return { tips: parsed.data };
}

/**
 * Aplica `tecnica.csv` por clave de `nombre_en` (ADR 0014, D1). Solo `revisado=si` se publica.
 * Una fila `revisado=si` o con `revisado` invalido que falla rechaza tambien el ejercicio; una
 * `revisado=no` que incumple CA-98 solo genera una advertencia.
 */
export function applyTechnique(
  candidates: readonly CatalogCandidate[],
  records: readonly RawRecord[],
  sourceFile = 'nombres-ejercicios.csv',
): TechniqueResult {
  const rejected: MapError[] = [];
  const warnings: MapError[] = [];
  const byKey = new Map(candidates.map((c) => [c.sourceKey, c]));
  const seen = new Map<string, number>();
  const dropped = new Set<string>();
  const published = new Map<string, [string, string, string, string]>();
  let pendingReview = 0;

  for (const record of records) {
    if (record.columnError !== undefined) {
      rejected.push({ file: TECHNIQUE_FILE, row: record.row, message: `columnas: ${record.columnError}` });
      continue;
    }
    const nameEn = record.fields.nombre_en ?? '';
    const key = slugify(nameEn);
    const target = byKey.get(key);
    if (target === undefined) {
      rejected.push({ file: TECHNIQUE_FILE, row: record.row, field: 'nombre_en', value: nameEn, message: 'no corresponde a ninguna fila valida de la lista' });
      continue;
    }
    const first = seen.get(key);
    if (first !== undefined) {
      rejected.push({ file: TECHNIQUE_FILE, row: record.row, field: 'nombre_en', value: nameEn, message: `consejos repetidos (ya estan en la fila ${first})` });
      continue;
    }
    seen.set(key, record.row);

    const dropExercise = (error: MapError): void => {
      rejected.push(error);
      dropped.add(key);
      rejected.push({
        file: sourceFile,
        row: target.row,
        field: 'nombre_en',
        value: target.nameEn,
        message: `ejercicio rechazado porque sus consejos son invalidos (${TECHNIQUE_FILE} fila ${record.row})`,
      });
    };

    const rawReviewed = record.fields.revisado ?? '';
    const reviewed = yesNo(rawReviewed);
    if (reviewed === undefined) {
      dropExercise({ file: TECHNIQUE_FILE, row: record.row, field: 'revisado', value: rawReviewed, message: 'debe ser si o no' });
      continue;
    }

    const checked = checkTips(record.fields);
    if ('problem' in checked) {
      const error: MapError = { file: TECHNIQUE_FILE, row: record.row, ...checked.problem };
      if (reviewed) dropExercise(error);
      else {
        warnings.push(error);
        pendingReview += 1;
      }
      continue;
    }
    if (reviewed) published.set(key, checked.tips);
    else pendingReview += 1;
  }

  const out: CatalogCandidate[] = [];
  for (const c of candidates) {
    if (dropped.has(c.sourceKey)) continue;
    const tips = published.get(c.sourceKey);
    out.push(tips === undefined ? c : { ...c, instructions: tips });
  }
  return { candidates: out, rejected, warnings, stats: { rowsRead: records.length, published: published.size, pendingReview } };
}

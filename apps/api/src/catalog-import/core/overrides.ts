import { existsSync } from 'node:fs';
import { mapCsvMuscle, muscleSchema, normalizeText, type Muscle, type TrackingType } from '@app/shared';
import { readDelimitedFile } from './csv.ts';
import { slugify, splitList } from './text.ts';
import type { CatalogCandidate, MapError, RawRecord } from './types.ts';

export const OVERRIDES_FILE = 'overrides.csv';
export const OVERRIDES_HEADER = ['nombre_en', 'tipo_registro', 'nucleo', 'musculos_secundarios', 'revisado'] as const;
export const REPLACEMENTS_FILE = 'reemplazos.csv';
export const REPLACEMENTS_HEADER = ['clave_vieja', 'clave_nueva'] as const;

const TRACKING_BY_CSV: Record<string, TrackingType> = {
  peso_reps: 'weight_reps',
  reps: 'reps',
  tiempo: 'time',
  distancia_tiempo: 'distance_time',
};

export interface Replacement {
  oldKey: string;
  newKey: string;
  row: number;
}

/** Lee un archivo opcional de datos propios: si no existe, es una lista vacia. */
export async function readOptionalCsv(path: string, header: readonly string[], label: string): Promise<RawRecord[]> {
  return existsSync(path) ? readDelimitedFile(path, header, label) : [];
}

export function yesNo(value: string): boolean | undefined {
  const v = normalizeText(value);
  if (v === 'si') return true;
  if (v === 'no') return false;
  return undefined;
}

interface ParsedOverride {
  trackingType?: TrackingType;
  isCore?: boolean;
  textReviewed?: boolean;
  secondaryMuscles?: Muscle[];
}

type Parsed = { ok: ParsedOverride } | { error: MapError };

function parseOverride(record: RawRecord, primary: Muscle): Parsed {
  const fail = (field: string, message: string, value?: string): Parsed => ({
    error: { file: OVERRIDES_FILE, row: record.row, field, message, ...(value === undefined ? {} : { value }) },
  });
  const f = record.fields;
  const out: ParsedOverride = {};

  const tracking = f.tipo_registro ?? '';
  if (tracking !== '') {
    const mapped = TRACKING_BY_CSV[normalizeText(tracking)];
    if (mapped === undefined) return fail('tipo_registro', 'tipo de registro invalido (peso_reps, reps, tiempo o distancia_tiempo)', tracking);
    out.trackingType = mapped;
  }
  for (const [column, key] of [['nucleo', 'isCore'], ['revisado', 'textReviewed']] as const) {
    const raw = f[column] ?? '';
    if (raw === '') continue;
    const value = yesNo(raw);
    if (value === undefined) return fail(column, 'debe ser si o no', raw);
    out[key] = value;
  }
  const secondary: Muscle[] = [];
  for (const name of splitList(f.musculos_secundarios ?? '')) {
    const direct = muscleSchema.safeParse(name);
    const code = mapCsvMuscle(name) ?? (direct.success ? direct.data : undefined);
    if (code === undefined) return fail('musculos_secundarios', 'musculo sin mapeo en la taxonomia', name);
    if (code === primary) return fail('musculos_secundarios', 'un secundario no puede ser el musculo principal', name);
    if (!secondary.includes(code)) secondary.push(code);
  }
  if (secondary.length > 0) out.secondaryMuscles = secondary;
  return { ok: out };
}

/**
 * Aplica `overrides.csv` por clave de `nombre_en`. Una fila de override invalida se rechaza y
 * tambien el ejercicio al que apunta, para no cargar un tipo de registro a medias.
 */
export function applyOverrides(
  candidates: readonly CatalogCandidate[],
  records: readonly RawRecord[],
  sourceFile = 'nombres-ejercicios.csv',
): { candidates: CatalogCandidate[]; rejected: MapError[] } {
  const rejected: MapError[] = [];
  const byKey = new Map(candidates.map((c) => [c.sourceKey, c]));
  const patches = new Map<string, ParsedOverride>();
  const seen = new Map<string, number>();
  const dropped = new Set<string>();

  for (const record of records) {
    if (record.columnError !== undefined) {
      rejected.push({ file: OVERRIDES_FILE, row: record.row, message: `columnas: ${record.columnError}` });
      continue;
    }
    const nameEn = record.fields.nombre_en ?? '';
    const key = slugify(nameEn);
    const target = byKey.get(key);
    if (target === undefined) {
      rejected.push({ file: OVERRIDES_FILE, row: record.row, field: 'nombre_en', value: nameEn, message: 'no corresponde a ninguna fila valida de la lista' });
      continue;
    }
    const first = seen.get(key);
    if (first !== undefined) {
      rejected.push({ file: OVERRIDES_FILE, row: record.row, field: 'nombre_en', value: nameEn, message: `override repetido (ya esta en la fila ${first})` });
      continue;
    }
    seen.set(key, record.row);
    const parsed = parseOverride(record, target.primaryMuscle);
    if ('error' in parsed) {
      rejected.push(parsed.error);
      dropped.add(key);
      rejected.push({
        file: sourceFile,
        row: target.row,
        field: 'nombre_en',
        value: target.nameEn,
        message: `ejercicio rechazado porque su override es invalido (${OVERRIDES_FILE} fila ${record.row})`,
      });
      continue;
    }
    patches.set(key, parsed.ok);
  }

  const out: CatalogCandidate[] = [];
  for (const c of candidates) {
    if (dropped.has(c.sourceKey)) continue;
    const patch = patches.get(c.sourceKey);
    out.push(
      patch === undefined
        ? c
        : {
            ...c,
            ...(patch.trackingType === undefined ? {} : { trackingType: patch.trackingType, trackingFromOverride: true }),
            ...(patch.isCore === undefined ? {} : { isCore: patch.isCore }),
            ...(patch.textReviewed === undefined ? {} : { textReviewed: patch.textReviewed }),
            ...(patch.secondaryMuscles === undefined ? {} : { secondaryMuscles: patch.secondaryMuscles }),
          },
    );
  }
  return { candidates: out, rejected };
}

/** Valida `reemplazos.csv`: la clave nueva debe existir en la fuente y la vieja ya no. */
export function checkReplacements(
  records: readonly RawRecord[],
  currentKeys: ReadonlySet<string>,
): { replacements: Replacement[]; rejected: MapError[] } {
  const replacements: Replacement[] = [];
  const rejected: MapError[] = [];
  const seenOld = new Map<string, number>();
  const keyFormat = /^[a-z0-9-]{2,100}$/u;

  for (const record of records) {
    const fail = (field: string | undefined, message: string, value?: string) =>
      rejected.push({ file: REPLACEMENTS_FILE, row: record.row, message, ...(field === undefined ? {} : { field }), ...(value === undefined ? {} : { value }) });
    if (record.columnError !== undefined) {
      fail(undefined, `columnas: ${record.columnError}`);
      continue;
    }
    const oldKey = record.fields.clave_vieja ?? '';
    const newKey = record.fields.clave_nueva ?? '';
    if (!keyFormat.test(oldKey)) { fail('clave_vieja', 'clave con formato invalido (a-z, 0-9 y guiones)', oldKey); continue; }
    if (!keyFormat.test(newKey)) { fail('clave_nueva', 'clave con formato invalido (a-z, 0-9 y guiones)', newKey); continue; }
    if (currentKeys.has(oldKey)) { fail('clave_vieja', 'la clave vieja sigue en la fuente; quitala de la lista antes de reemplazarla', oldKey); continue; }
    if (!currentKeys.has(newKey)) { fail('clave_nueva', 'la clave nueva no existe entre los ejercicios validos de la fuente', newKey); continue; }
    const first = seenOld.get(oldKey);
    if (first !== undefined) { fail('clave_vieja', `clave repetida (ya esta en la fila ${first})`, oldKey); continue; }
    seenOld.set(oldKey, record.row);
    replacements.push({ oldKey, newKey, row: record.row });
  }
  return { replacements, rejected };
}

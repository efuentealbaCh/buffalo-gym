import { exerciseMap, MUSCLE_MAP, MUSCLES, type Muscle, type MuscleMapEntry } from '@app/shared';
import type { CatalogCandidate } from './types.ts';

export type MapReviewReason =
  | 'primary_group_mismatch' // grupo del principal distinto de la parte del cuerpo (y la parte no es full_body); informativo
  | 'secondary_not_drawable' // un secundario no tiene region
  | 'secondaries_hidden' // principal no dibujable con secundarios dibujables (CA-89 los oculta)
  | 'secondary_redundant'; // todas las regiones del secundario ya son del principal

export interface MuscleMapReport {
  /** Candidatos validos. */
  total: number;
  /** Con mode 'highlight'. */
  highlighted: number;
  /** Con mode 'not_drawable'. */
  notDrawable: number;
  withoutSecondaries: number;
  deepPrimary: number;
  review: { row: number; name: string; reasons: MapReviewReason[] }[];
}

const GROUP_BY_MUSCLE = new Map<Muscle, string>(MUSCLES.map((m) => [m.code, m.group]));

function isDeep(entry: MuscleMapEntry): boolean {
  return entry.kind === 'regions' && entry.depth === 'deep';
}

/** Un secundario es redundante si todo lo que resaltaria ya lo resalta el principal. */
function isRedundant(primary: MuscleMapEntry, secondary: MuscleMapEntry): boolean {
  if (primary.kind === 'whole_figure') return secondary.kind !== 'not_drawable';
  if (primary.kind !== 'regions' || secondary.kind !== 'regions') return false;
  return secondary.front.every((r) => primary.front.includes(r)) && secondary.back.every((r) => primary.back.includes(r));
}

/** Resumen de CA-92: como se vera el mapa de cada ejercicio y que filas revisar. */
export function buildMuscleMapReport(candidates: readonly CatalogCandidate[]): MuscleMapReport {
  const report: MuscleMapReport = { total: candidates.length, highlighted: 0, notDrawable: 0, withoutSecondaries: 0, deepPrimary: 0, review: [] };
  for (const c of candidates) {
    const map = exerciseMap(c.primaryMuscle, c.secondaryMuscles);
    if (map.mode === 'highlight') report.highlighted += 1;
    else report.notDrawable += 1;
    if (c.secondaryMuscles.length === 0) report.withoutSecondaries += 1;
    const primary: MuscleMapEntry = MUSCLE_MAP[c.primaryMuscle];
    if (isDeep(primary)) report.deepPrimary += 1;

    const reasons: MapReviewReason[] = [];
    if (c.bodyPart !== 'full_body' && GROUP_BY_MUSCLE.get(c.primaryMuscle) !== c.bodyPart) reasons.push('primary_group_mismatch');
    const secondaries = c.secondaryMuscles.map((m): MuscleMapEntry => MUSCLE_MAP[m]);
    if (secondaries.some((e) => e.kind === 'not_drawable')) reasons.push('secondary_not_drawable');
    if (primary.kind === 'not_drawable' && secondaries.some((e) => e.kind !== 'not_drawable')) reasons.push('secondaries_hidden');
    if (primary.kind !== 'not_drawable' && secondaries.some((e) => isRedundant(primary, e))) reasons.push('secondary_redundant');
    if (reasons.length > 0) report.review.push({ row: c.row, name: c.name, reasons });
  }
  return report;
}

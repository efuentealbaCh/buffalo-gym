import { BODY_PARTS, normalizeText, type BodyPart, type Equipment } from '@app/shared';
import type { CatalogCandidate } from './types.ts';

/** Lo minimo de un ejercicio que necesitan los informes (sirve para el CSV y para filas de la base). */
export interface ExerciseView {
  row?: number;
  name: string;
  nameEn: string;
  bodyPart: BodyPart;
  equipment: readonly Equipment[];
}

export interface Suspect {
  row: number;
  name: string;
  reasons: string[];
}

const TIME_KEYWORDS = [
  'plancha', 'hold', 'estiramiento', 'postura', 'gato-vaca', 'movilidad', 'colgarse', 'sentadilla profunda', 'paseo del granjero',
];

/**
 * Informe de revision (ADR 0007): sospechosos de tiempo o distancia y de solo reps, para que el
 * usuario los pase a `overrides.csv`. No cambia nada por si solo; omite lo que ya tiene override.
 */
export function findSuspects(candidates: readonly CatalogCandidate[]): { timeOrDistance: Suspect[]; repsOnly: Suspect[] } {
  const timeOrDistance: Suspect[] = [];
  const repsOnly: Suspect[] = [];
  for (const c of candidates) {
    if (c.trackingFromOverride) continue;
    const reasons: string[] = [];
    if (c.bodyPart === 'cardio') reasons.push('parte del cuerpo cardio');
    if (c.equipment.includes('none')) reasons.push('equipamiento ninguno');
    const name = normalizeText(c.name);
    for (const keyword of TIME_KEYWORDS) {
      if (name.includes(keyword)) reasons.push(`el nombre contiene "${keyword}"`);
    }
    if (reasons.length > 0) {
      timeOrDistance.push({ row: c.row, name: c.name, reasons });
    } else if (c.equipment.length === 1 && c.equipment[0] === 'bodyweight') {
      repsOnly.push({ row: c.row, name: c.name, reasons: ['solo peso corporal: con peso y reps el peso es obligatorio'] });
    }
  }
  return { timeOrDistance, repsOnly };
}

export interface CoverageRow {
  bodyPart: BodyPart;
  total: number;
  /** Lo que falta del grupo: un ejercicio con peso corporal y uno con mancuernas. */
  missing: ('bodyweight' | 'dumbbell')[];
}

/** CAT-04: por parte del cuerpo, comprueba que haya uno con peso corporal y uno con mancuernas. */
export function coverageByBodyPart(items: readonly ExerciseView[]): CoverageRow[] {
  return BODY_PARTS.map(({ code }) => {
    const group = items.filter((i) => i.bodyPart === code);
    const missing: CoverageRow['missing'] = [];
    if (!group.some((i) => i.equipment.includes('bodyweight'))) missing.push('bodyweight');
    if (!group.some((i) => i.equipment.includes('dumbbell'))) missing.push('dumbbell');
    return { bodyPart: code, total: group.length, missing };
  });
}

/** CAT-05: heuristica de nombres que parecen solo en ingles (el nombre en espanol igual al ingles). */
export function englishOnlyWarnings(items: readonly ExerciseView[]): { row: number | undefined; name: string }[] {
  return items
    .filter((i) => normalizeText(i.name) === normalizeText(i.nameEn))
    .map((i) => ({ row: i.row, name: i.name }));
}

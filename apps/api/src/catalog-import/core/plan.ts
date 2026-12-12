import type { BodyPart, Equipment, Muscle, TrackingType } from '@app/shared';
import type { Replacement } from './overrides.ts';
import type { CatalogCandidate } from './types.ts';

export interface ExistingExercise {
  id: string;
  sourceKey: string;
  name: string;
  nameEn: string | null;
  aliases: string[];
  bodyPart: BodyPart;
  primaryMuscle: Muscle;
  secondaryMuscles: Muscle[];
  equipment: Equipment[];
  trackingType: TrackingType;
  isCore: boolean;
  instructions: string[];
  textReviewed: boolean;
  status: 'published' | 'retired';
  replacedBy: string | null;
}

export interface PlanUpdate {
  id: string;
  candidate: CatalogCandidate;
  changedFields: string[];
}

export interface PlanRetire {
  id: string;
  sourceKey: string;
  /** Clave del ejercicio que lo reemplaza (se resuelve a id al aplicar). */
  replacedByKey: string | null;
}

export interface Plan {
  inserts: CatalogCandidate[];
  updates: PlanUpdate[];
  retires: PlanRetire[];
  unchanged: number;
  /** Se omitio el retiro general porque hubo filas rechazadas. */
  retirementSkipped: boolean;
  changed: boolean;
}

const sameList = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((v, i) => v === b[i]);

function diff(existing: ExistingExercise, c: CatalogCandidate): string[] {
  const changed: string[] = [];
  if (existing.name !== c.name) changed.push('name');
  if (existing.nameEn !== c.nameEn) changed.push('nameEn');
  if (!sameList(existing.aliases, c.aliases)) changed.push('aliases');
  if (existing.bodyPart !== c.bodyPart) changed.push('bodyPart');
  if (existing.primaryMuscle !== c.primaryMuscle) changed.push('primaryMuscle');
  if (!sameList(existing.secondaryMuscles, c.secondaryMuscles)) changed.push('secondaryMuscles');
  if (!sameList(existing.equipment, c.equipment)) changed.push('equipment');
  if (existing.trackingType !== c.trackingType) changed.push('trackingType');
  if (existing.isCore !== c.isCore) changed.push('isCore');
  if (!sameList(existing.instructions, c.instructions)) changed.push('instructions');
  if (existing.textReviewed !== c.textReviewed) changed.push('textReviewed');
  if (existing.status !== 'published') changed.push('status');
  if (existing.replacedBy !== null) changed.push('replacedBy');
  return changed;
}

/**
 * Diferencias entre la fuente y la base por `(source_id, source_key)` (CA-42). No borra nada:
 * lo que desaparece se retira (`retired`), con `replaced_by` si hay un reemplazo explicito.
 * `canRetire` es falso cuando hubo filas rechazadas: una clave ausente podria ser una fila rechazada.
 */
export function buildPlan(
  existing: readonly ExistingExercise[],
  candidates: readonly CatalogCandidate[],
  replacements: readonly Replacement[],
  canRetire: boolean,
): Plan {
  const byKey = new Map(existing.map((e) => [e.sourceKey, e]));
  const idToKey = new Map(existing.map((e) => [e.id, e.sourceKey]));
  const inserts: CatalogCandidate[] = [];
  const updates: PlanUpdate[] = [];
  let unchanged = 0;

  for (const c of candidates) {
    const current = byKey.get(c.sourceKey);
    if (current === undefined) {
      inserts.push(c);
      continue;
    }
    const changedFields = diff(current, c);
    if (changedFields.length === 0) unchanged += 1;
    else updates.push({ id: current.id, candidate: c, changedFields });
  }

  const present = new Set(candidates.map((c) => c.sourceKey));
  const replacementByOld = new Map(replacements.map((r) => [r.oldKey, r.newKey]));
  const retires: PlanRetire[] = [];
  for (const current of existing) {
    if (present.has(current.sourceKey)) continue;
    const replacedByKey = replacementByOld.get(current.sourceKey) ?? null;
    const alreadyRetired = current.status === 'retired';
    const currentReplacedKey = current.replacedBy === null ? null : (idToKey.get(current.replacedBy) ?? null);
    if (alreadyRetired) {
      if (replacedByKey !== null && replacedByKey !== currentReplacedKey) {
        retires.push({ id: current.id, sourceKey: current.sourceKey, replacedByKey });
      }
    } else if (replacedByKey !== null || canRetire) {
      retires.push({ id: current.id, sourceKey: current.sourceKey, replacedByKey });
    }
  }

  return {
    inserts,
    updates,
    retires,
    unchanged,
    retirementSkipped: !canRetire,
    changed: inserts.length + updates.length + retires.length > 0,
  };
}

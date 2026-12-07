import { formatWeight, toNanoKg, type Weight, type WorkoutSetData } from '@app/shared';
import { t } from '../../i18n/index.ts';

/** Una serie como texto: «62,5 kg × 8», «45 s», «5000 m». */
export function formatSet(set: Pick<WorkoutSetData, 'weight' | 'reps' | 'durationS' | 'distanceM'>, unit: 'kg' | 'lb'): string {
  const parts: string[] = [];
  const w: Weight | null = set.weight;
  if (w) parts.push(`${formatWeight(toNanoKg(w), unit)} ${unit}`);
  if (set.reps !== null) parts.push(`${w ? '× ' : ''}${set.reps}${w ? '' : ` ${t('session.reps.unit')}`}`);
  if (set.durationS !== null) parts.push(`${set.durationS} s`);
  if (set.distanceM !== null) parts.push(`${String(set.distanceM).replace('.', ',')} m`);
  return parts.join(' ');
}

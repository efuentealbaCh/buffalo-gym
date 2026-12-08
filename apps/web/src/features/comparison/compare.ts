import { type RecordSummary, type TrackingType, type WeightReps, formatWeight, toNanoKg } from '@app/shared';
import { t } from '../../i18n/index.ts';

export interface CompareRow {
  label: string;
  me: string;
  peer: string;
}

const NONE = '—';

/** Filas lado a lado de dos récords, con el peso en la unidad de quien mira (CA-52, ADR 0010). */
export function compareRows(type: TrackingType, me: RecordSummary | null, peer: RecordSummary | null, unit: 'kg' | 'lb') {
  const weight = (nano: number) => `${formatWeight(nano, unit)} ${unit}`;
  const best = (w: WeightReps | undefined) => (w ? `${weight(toNanoKg(w.weight))} × ${w.reps}` : NONE);
  const value = (n: number | undefined, suffix: string) => (n === undefined ? NONE : `${String(n).replace('.', ',')}${suffix}`);
  const row = (label: string, pick: (r: RecordSummary) => string): CompareRow => ({ label, me: me ? pick(me) : NONE, peer: peer ? pick(peer) : NONE });

  if (type === 'reps') return { main: [row(t('compare.best.reps'), (r) => value(r.bestReps, ''))], byWeight: [] };
  if (type === 'time') return { main: [row(t('compare.best.time'), (r) => value(r.bestDurationS, ' s'))], byWeight: [] };
  if (type === 'distance_time') {
    return { main: [row(t('compare.best.distance'), (r) => value(r.bestDistanceM, ' m')), row(t('compare.best.time'), (r) => value(r.bestDurationS, ' s'))], byWeight: [] };
  }
  // Se unen los pesos de ambos; los que se ven igual en la unidad elegida comparten fila.
  const rows = new Map<string, { nano: number; me?: number; peer?: number }>();
  const add = (side: 'me' | 'peer', list: WeightReps[] | undefined) => {
    for (const entry of list ?? []) {
      const nano = toNanoKg(entry.weight);
      const label = weight(nano);
      const current = rows.get(label) ?? { nano };
      current[side] = Math.max(current[side] ?? 0, entry.reps);
      rows.set(label, current);
    }
  };
  add('me', me?.repsByWeight);
  add('peer', peer?.repsByWeight);
  const byWeight: CompareRow[] = [...rows.entries()]
    .sort(([, a], [, b]) => b.nano - a.nano)
    .map(([label, r]) => ({ label, me: value(r.me, ''), peer: value(r.peer, '') }));
  return { main: [row(t('compare.maxweight'), (r) => best(r.bestWeight))], byWeight };
}

/**
 * Constancia (CA-53): sesiones por semana en las últimas 4 semanas. Las semanas van de lunes a
 * domingo en la hora de America/Santiago (NF-05); se identifican por la fecha local del lunes.
 */

export const CONSISTENCY_TIME_ZONE = 'America/Santiago';
export const CONSISTENCY_WEEKS = 4;

const dateParts = new Intl.DateTimeFormat('en-CA', {
  timeZone: CONSISTENCY_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

function toDate(instant: Date | string): Date {
  const date = typeof instant === 'string' ? new Date(instant) : instant;
  if (Number.isNaN(date.getTime())) throw new RangeError('Fecha inválida');
  return date;
}

function isoDay(utcMs: number): string {
  return new Date(utcMs).toISOString().slice(0, 10);
}

/** Lunes (aaaa-mm-dd, hora de Santiago) de la semana que contiene el instante. */
export function weekStartOf(instant: Date | string): string {
  const parts = dateParts.formatToParts(toDate(instant));
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  const localMidnight = Date.UTC(get('year'), get('month') - 1, get('day'));
  const sinceMonday = (new Date(localMidnight).getUTCDay() + 6) % 7;
  return isoDay(localMidnight - sinceMonday * 86_400_000);
}

/** Lunes de las últimas `weeks` semanas, de la más antigua a la actual. */
export function recentWeekStarts(now: Date | string, weeks: number = CONSISTENCY_WEEKS): string[] {
  const current = Date.parse(`${weekStartOf(now)}T00:00:00Z`);
  return Array.from({ length: weeks }, (_, i) => isoDay(current - (weeks - 1 - i) * 7 * 86_400_000));
}

/** Sesiones por semana (con ceros) para las últimas semanas; ignora lo que cae fuera de ellas. */
export function sessionsPerWeek(
  startedAt: readonly (Date | string)[],
  now: Date | string,
  weeks: number = CONSISTENCY_WEEKS,
): Array<{ weekStart: string; count: number }> {
  const starts = recentWeekStarts(now, weeks);
  const counts = new Map(starts.map((start) => [start, 0]));
  for (const instant of startedAt) {
    const start = weekStartOf(instant);
    const count = counts.get(start);
    if (count !== undefined) counts.set(start, count + 1);
  }
  return starts.map((weekStart) => ({ weekStart, count: counts.get(weekStart) ?? 0 }));
}

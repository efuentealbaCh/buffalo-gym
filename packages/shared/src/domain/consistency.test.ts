import { describe, expect, it } from 'vitest';
import { CONSISTENCY_TIME_ZONE, CONSISTENCY_WEEKS, recentWeekStarts, sessionsPerWeek, weekStartOf } from './consistency.ts';

describe('weekStartOf (lunes a domingo, America/Santiago)', () => {
  it('usa la zona de Santiago', () => {
    expect(CONSISTENCY_TIME_ZONE).toBe('America/Santiago');
    expect(CONSISTENCY_WEEKS).toBe(4);
  });

  it('un miércoles pertenece a la semana que empezó el lunes', () => {
    expect(weekStartOf('2026-12-02T15:00:00.000Z')).toBe('2026-11-30');
  });

  it('el domingo 23:59:59 local (verano, UTC-3) sigue en la semana anterior', () => {
    expect(weekStartOf('2026-12-07T02:59:59.000Z')).toBe('2026-11-30');
  });

  it('el lunes 00:00:00 local (verano, UTC-3) abre una semana nueva', () => {
    expect(weekStartOf('2026-12-07T03:00:00.000Z')).toBe('2026-12-07');
  });

  it('en invierno (UTC-4) los límites se corren una hora', () => {
    expect(weekStartOf('2026-07-06T03:59:59.000Z')).toBe('2026-06-29');
    expect(weekStartOf('2026-07-06T04:00:00.000Z')).toBe('2026-07-06');
  });

  it('un instante que en UTC ya es lunes pero en Santiago aún es domingo', () => {
    expect(weekStartOf('2026-12-07T01:00:00.000Z')).toBe('2026-11-30');
  });

  it('cruza el cambio de año', () => {
    expect(weekStartOf('2027-01-01T12:00:00.000Z')).toBe('2026-12-28');
  });

  it('acepta Date y rechaza fechas inválidas', () => {
    expect(weekStartOf(new Date('2026-12-02T15:00:00.000Z'))).toBe('2026-11-30');
    expect(() => weekStartOf('no es fecha')).toThrow(RangeError);
  });
});

describe('recentWeekStarts', () => {
  it('devuelve las 4 últimas semanas, de la más antigua a la actual', () => {
    expect(recentWeekStarts('2026-12-09T15:00:00.000Z')).toEqual(['2026-11-16', '2026-11-23', '2026-11-30', '2026-12-07']);
  });

  it('cruza el cambio de año y de mes', () => {
    expect(recentWeekStarts('2027-01-06T15:00:00.000Z')).toEqual(['2026-12-14', '2026-12-21', '2026-12-28', '2027-01-04']);
  });

  it('acepta otra cantidad de semanas', () => {
    expect(recentWeekStarts('2026-12-09T15:00:00.000Z', 1)).toEqual(['2026-12-07']);
  });
});

describe('sessionsPerWeek (constancia, CA-53)', () => {
  const now = '2026-12-09T15:00:00.000Z';

  it('cuenta sesiones por semana y deja ceros', () => {
    const result = sessionsPerWeek(
      [
        '2026-12-07T10:00:00.000Z',
        '2026-12-08T10:00:00.000Z',
        '2026-12-01T10:00:00.000Z',
        '2026-11-17T10:00:00.000Z',
      ],
      now,
    );
    expect(result).toEqual([
      { weekStart: '2026-11-16', count: 1 },
      { weekStart: '2026-11-23', count: 0 },
      { weekStart: '2026-11-30', count: 1 },
      { weekStart: '2026-12-07', count: 2 },
    ]);
  });

  it('ignora lo anterior a las 4 semanas y lo futuro', () => {
    const result = sessionsPerWeek(['2026-11-15T10:00:00.000Z', '2026-12-20T10:00:00.000Z'], now);
    expect(result.map((w) => w.count)).toEqual([0, 0, 0, 0]);
  });

  it('el límite entre semanas usa la hora de Santiago', () => {
    const result = sessionsPerWeek(['2026-12-07T02:59:59.000Z', '2026-12-07T03:00:00.000Z'], now);
    expect(result.map((w) => w.count)).toEqual([0, 0, 1, 1]);
  });

  it('sin sesiones devuelve 4 semanas en cero', () => {
    expect(sessionsPerWeek([], now)).toHaveLength(4);
  });
});

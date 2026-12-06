import { describe, expect, it } from 'vitest';
import { formatCount, formatDate } from './format.ts';

describe('formatDate (dd-mm-aaaa en America/Santiago, NF-05)', () => {
  it('formatea una fecha de mediodía', () => {
    expect(formatDate('2026-12-13T15:00:00.000Z')).toBe('13-12-2026');
  });

  it('usa la fecha de Chile, no la UTC: 02:00 UTC del 14 sigue siendo 13 en Santiago (verano, UTC-3)', () => {
    expect(formatDate('2026-12-14T02:00:00.000Z')).toBe('13-12-2026');
  });

  it('cambia de día en Chile antes que en UTC en invierno (UTC-4): 03:59 UTC aún es el día anterior', () => {
    expect(formatDate('2026-07-02T03:59:00.000Z')).toBe('01-07-2026');
    expect(formatDate('2026-07-02T04:00:00.000Z')).toBe('02-07-2026');
  });
});

describe('formatCount', () => {
  it('usa punto de miles', () => {
    expect(formatCount(1000)).toBe('1.000');
    expect(formatCount(5)).toBe('5');
  });
});

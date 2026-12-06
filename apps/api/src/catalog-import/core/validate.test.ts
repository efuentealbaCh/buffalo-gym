import { describe, expect, it } from 'vitest';
import { candidate } from './fixtures.ts';
import { validateCandidates } from './validate.ts';

const FILE = 'x.csv';

describe('validateCandidates', () => {
  it('acepta candidatos validos y distintos', () => {
    const result = validateCandidates(
      [candidate(), candidate({ row: 3, sourceKey: 'pull-up', name: 'Dominadas', nameEn: 'Pull-up' })],
      FILE,
    );
    expect(result.valid).toHaveLength(2);
    expect(result.rejected).toEqual([]);
  });

  it('rechaza el nombre repetido (sin tildes ni mayusculas) senalando la fila original', () => {
    const result = validateCandidates(
      [candidate(), candidate({ row: 9, sourceKey: 'otro', nameEn: 'Otro', name: 'PRESS DE BANCA CON BARRA' })],
      FILE,
    );
    expect(result.valid).toHaveLength(1);
    expect(result.rejected).toEqual([
      expect.objectContaining({ row: 9, field: 'nombre', message: expect.stringContaining('fila 2') }),
    ]);
  });

  it('rechaza el nombre_en repetido aunque cambie el nombre', () => {
    const result = validateCandidates(
      [candidate(), candidate({ row: 5, name: 'Otro nombre', nameEn: 'barbell  BENCH press' })],
      FILE,
    );
    expect(result.rejected).toEqual([expect.objectContaining({ row: 5, field: 'nombre_en' })]);
  });

  it('rechaza un nombre de un solo caracter (minimo 2) con fila y campo', () => {
    const result = validateCandidates([candidate({ row: 4, name: 'X' })], FILE);
    expect(result.rejected).toEqual([expect.objectContaining({ file: FILE, row: 4, field: 'nombre' })]);
  });

  it('rechaza un tipo de registro fuera de la taxonomia', () => {
    const result = validateCandidates([candidate({ trackingType: 'foo' as never })], FILE);
    expect(result.rejected[0]?.field).toBe('tipo_registro');
  });
});

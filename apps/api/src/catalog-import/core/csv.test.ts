import { describe, expect, it } from 'vitest';
import { CatalogFileError } from './types.ts';
import { parseDelimited } from './csv.ts';

const HEADER = ['a', 'b'] as const;

describe('parseDelimited', () => {
  it('lee filas con su numero de linea real y salta lineas en blanco', () => {
    const rows = parseDelimited('a;b\n1;2\n\n3;4\n', HEADER, 'x.csv');
    expect(rows).toEqual([
      { row: 2, fields: { a: '1', b: '2' } },
      { row: 4, fields: { a: '3', b: '4' } },
    ]);
  });
  it('acepta BOM y CRLF', () => {
    const rows = parseDelimited('﻿a;b\r\n1;2\r\n', HEADER, 'x.csv');
    expect(rows).toEqual([{ row: 2, fields: { a: '1', b: '2' } }]);
  });
  it('falla todo el archivo si la cabecera no es exacta', () => {
    expect(() => parseDelimited('a;c\n1;2\n', HEADER, 'x.csv')).toThrowError(CatalogFileError);
    expect(() => parseDelimited('a;c\n1;2\n', HEADER, 'x.csv')).toThrowError(/x\.csv.*cabecera/);
    expect(() => parseDelimited('', HEADER, 'x.csv')).toThrowError(/cabecera/);
  });
  it('una fila con otra cantidad de columnas se devuelve marcada, sin perder la fila', () => {
    const rows = parseDelimited('a;b\n1;2;3\n', HEADER, 'x.csv');
    expect(rows).toEqual([{ row: 2, fields: {}, columnError: 'se esperaban 2 columnas y hay 3' }]);
  });
});

import { describe, expect, it } from 'vitest';
import { instructionsOf } from './service.ts';

describe('instructionsOf', () => {
  it('devuelve la tupla de 4 consejos tal cual', () => {
    expect(instructionsOf(['a', 'b', 'c', 'd'])).toEqual(['a', 'b', 'c', 'd']);
  });
  it('sin consejos devuelve []', () => {
    expect(instructionsOf([])).toEqual([]);
  });
  it('filas historicas con 3 o 5 pasos no se exponen (no cumplen el contrato)', () => {
    expect(instructionsOf(['a', 'b', 'c'])).toEqual([]);
    expect(instructionsOf(['a', 'b', 'c', 'd', 'e'])).toEqual([]);
  });
});

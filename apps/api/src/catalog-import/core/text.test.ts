import { describe, expect, it } from 'vitest';
import { slugify, splitList } from './text.ts';

describe('slugify', () => {
  it('convierte a minusculas ASCII con guiones', () => {
    expect(slugify('Barbell bench press')).toBe('barbell-bench-press');
  });
  it('quita tildes, apostrofes y simbolos', () => {
    expect(slugify("Farmer's walk (heavy)")).toBe('farmers-walk-heavy');
    expect(slugify('  Crunch   Ábdominal--X ')).toBe('crunch-abdominal-x');
  });
  it('devuelve vacio si no queda nada', () => {
    expect(slugify('!!!')).toBe('');
  });
});

describe('splitList', () => {
  it('separa por |, recorta, quita vacios y repetidos conservando el orden', () => {
    expect(splitList(' a | b ||a| c ')).toEqual(['a', 'b', 'c']);
  });
  it('una celda vacia es una lista vacia', () => {
    expect(splitList('')).toEqual([]);
    expect(splitList('  ')).toEqual([]);
  });
});

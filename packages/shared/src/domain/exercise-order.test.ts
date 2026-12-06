import { describe, expect, it } from 'vitest';
import { sortExercisesForPicker } from './exercise-order.ts';

const ex = (id: string, name: string) => ({ id, name });

describe('sortExercisesForPicker (RP-03, CA-13)', () => {
  const exercises = [ex('a', 'Sentadilla'), ex('b', 'Remo'), ex('c', 'Press de banca'), ex('d', 'Curl'), ex('e', 'Álzate')];

  it('favoritos, luego usados (el más reciente primero) y luego el resto por nombre', () => {
    const sorted = sortExercisesForPicker(exercises, {
      favorites: new Set(['d']),
      lastUsedAt: new Map([
        ['a', '2026-11-01T10:00:00.000Z'],
        ['b', '2026-11-20T10:00:00.000Z'],
      ]),
    });
    expect(sorted.map((e) => e.id)).toEqual(['d', 'b', 'a', 'e', 'c']);
  });

  it('entre favoritos, los usados antes y más recientes primero; luego por nombre', () => {
    const sorted = sortExercisesForPicker(exercises, {
      favorites: new Set(['a', 'b', 'c']),
      lastUsedAt: new Map([['a', '2026-11-01T10:00:00.000Z']]),
    });
    expect(sorted.map((e) => e.id).slice(0, 3)).toEqual(['a', 'c', 'b']);
  });

  it('el resto se ordena por nombre sin tildes ni mayúsculas', () => {
    const sorted = sortExercisesForPicker([ex('1', 'zancada'), ex('2', 'Álzate'), ex('3', 'barra')], {
      favorites: new Set(),
      lastUsedAt: new Map(),
    });
    expect(sorted.map((e) => e.id)).toEqual(['2', '3', '1']);
  });

  it('no muta la lista de entrada y conserva el resto de campos', () => {
    const input = [{ id: 'x', name: 'B', extra: 1 }, { id: 'y', name: 'A', extra: 2 }];
    const copy = [...input];
    const sorted = sortExercisesForPicker(input, { favorites: new Set(), lastUsedAt: new Map() });
    expect(input).toEqual(copy);
    expect(sorted[0]).toEqual({ id: 'y', name: 'A', extra: 2 });
  });

  it('es determinista con nombres iguales (desempata por id)', () => {
    const sorted = sortExercisesForPicker([ex('2', 'Curl'), ex('1', 'Curl')], { favorites: new Set(), lastUsedAt: new Map() });
    expect(sorted.map((e) => e.id)).toEqual(['1', '2']);
  });
});

import { describe, expect, it } from 'vitest';
import { filterByMyGym, isAvailableInMyGym } from './gym-filter.ts';

describe('isAvailableInMyGym (CA-15)', () => {
  it('exige todo el equipamiento que pide el ejercicio', () => {
    expect(isAvailableInMyGym(['barbell', 'bench'], ['barbell', 'bench', 'rack'])).toBe(true);
    expect(isAvailableInMyGym(['barbell', 'bench'], ['barbell'])).toBe(false);
  });

  it('peso corporal y «ninguno» siempre cuentan como disponibles', () => {
    expect(isAvailableInMyGym(['bodyweight'], [])).toBe(true);
    expect(isAvailableInMyGym(['none'], [])).toBe(true);
    expect(isAvailableInMyGym(['bodyweight', 'bench'], [])).toBe(false);
    expect(isAvailableInMyGym(['bodyweight', 'bench'], ['bench'])).toBe(true);
  });

  it('sin equipamiento declarado no hay nada disponible salvo lo anterior', () => {
    expect(isAvailableInMyGym(['dumbbell'], [])).toBe(false);
  });
});

describe('filterByMyGym', () => {
  const exercises = [
    { id: 'a', equipment: ['barbell', 'bench'] },
    { id: 'b', equipment: ['bodyweight'] },
    { id: 'c', equipment: ['cable'] },
  ] as const;

  it('desactivado devuelve todo, en el mismo orden', () => {
    expect(filterByMyGym(exercises, { myGymEnabled: false, equipment: [] }).map((e) => e.id)).toEqual(['a', 'b', 'c']);
  });

  it('activado deja solo lo que se puede hacer', () => {
    expect(
      filterByMyGym(exercises, { myGymEnabled: true, equipment: ['barbell', 'bench'] }).map((e) => e.id),
    ).toEqual(['a', 'b']);
  });

  it('activado sin equipamiento deja solo peso corporal', () => {
    expect(filterByMyGym(exercises, { myGymEnabled: true, equipment: [] }).map((e) => e.id)).toEqual(['b']);
  });
});

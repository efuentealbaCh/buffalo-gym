import { describe, expect, it } from 'vitest';
import { diffSharing, orderPair } from './logic.ts';

const A = '00000000-0000-4000-8000-00000000000a';
const B = 'ffffffff-ffff-4fff-8fff-ffffffffffff';

describe('orderPair', () => {
  it('ordena el par como exige CHECK (user_a < user_b), sin importar el orden de entrada', () => {
    expect(orderPair(A, B)).toEqual({ userA: A, userB: B });
    expect(orderPair(B, A)).toEqual({ userA: A, userB: B });
  });
});

describe('diffSharing', () => {
  const none = { records: false, consistency: false, hiddenExerciseIds: [] as string[] };

  it('sin cambios no produce nada (idempotente)', () => {
    const state = { records: true, consistency: false, hiddenExerciseIds: ['x'] };
    expect(diffSharing(state, { ...state })).toEqual({ grantsAdded: [], grantsRemoved: [], hidden: [], shown: [] });
  });

  it('detecta categorias concedidas y retiradas', () => {
    const diff = diffSharing({ ...none, records: true }, { ...none, consistency: true });
    expect(diff.grantsAdded).toEqual(['consistency']);
    expect(diff.grantsRemoved).toEqual(['records']);
  });

  it('detecta ejercicios ocultados y mostrados, y quita duplicados', () => {
    const diff = diffSharing({ ...none, hiddenExerciseIds: ['a', 'b'] }, { ...none, hiddenExerciseIds: ['b', 'c', 'c'] });
    expect(diff.hidden).toEqual(['c']);
    expect(diff.shown).toEqual(['a']);
  });
});

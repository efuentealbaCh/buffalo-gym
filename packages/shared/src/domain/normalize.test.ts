import { describe, expect, it } from 'vitest';
import { matchesQuery, normalizeText } from './normalize.ts';

describe('normalizeText', () => {
  it('quita tildes y pasa a minúsculas', () => {
    expect(normalizeText('Tríceps')).toBe('triceps');
    expect(normalizeText('PRESS DE BANCA')).toBe('press de banca');
  });

  it('trata la eñe como n (sin diacríticos)', () => {
    expect(normalizeText('Pañuelo')).toBe('panuelo');
  });

  it('recorta y colapsa espacios', () => {
    expect(normalizeText('  press   de  banca ')).toBe('press de banca');
  });

  it('acepta texto ya descompuesto (NFD) igual que compuesto (NFC)', () => {
    expect(normalizeText('é')).toBe(normalizeText('é'));
  });

  it('devuelve cadena vacía para solo espacios', () => {
    expect(normalizeText('   ')).toBe('');
  });
});

describe('matchesQuery', () => {
  const fields = ['Press de banca con barra', 'banca', 'press plano'];

  it('una consulta vacía coincide con todo', () => {
    expect(matchesQuery('  ', fields)).toBe(true);
  });

  it('encuentra sin tildes ni mayúsculas', () => {
    expect(matchesQuery('PRÉSS', fields)).toBe(true);
  });

  it('exige que todas las palabras aparezcan, en cualquier campo y orden', () => {
    expect(matchesQuery('barra plano', fields)).toBe(true);
    expect(matchesQuery('barra sentadilla', fields)).toBe(false);
  });

  it('encuentra por alias (otro campo)', () => {
    expect(matchesQuery('bench', ['Barbell bench press'])).toBe(true);
    expect(matchesQuery('lagartijas', ['Flexiones de brazos', 'lagartijas'])).toBe(true);
  });
});

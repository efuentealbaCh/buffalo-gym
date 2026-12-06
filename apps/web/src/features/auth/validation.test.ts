import { describe, expect, it } from 'vitest';
import { type AccountDraft, validateAccount } from './validation.ts';

const valid: AccountDraft = { displayName: 'Ana', username: 'ana_01', password: 'clave-larga-1', code: 'bg-abc', terms: true, privacy: true, adult: true };

describe('validateAccount', () => {
  it('sin errores con datos válidos', () => {
    expect(validateAccount(valid, 'invite')).toEqual({});
  });

  it('las tres casillas nacen sin marcar y cada una tiene su error (CA-49)', () => {
    const errors = validateAccount({ ...valid, terms: false, privacy: false, adult: false }, 'invite');
    expect(errors.terms).toBe('Para crear tu cuenta tienes que aceptar los términos de uso.');
    expect(errors.privacy).toBe('Para crear tu cuenta tienes que aceptar el aviso de privacidad.');
    expect(errors.adult).toBe('Buffalo Gym es solo para mayores de 18 años.');
  });

  it('nombre visible vacío o solo espacios', () => {
    expect(validateAccount({ ...valid, displayName: '   ' }, 'invite').displayName).toBe('Escribe un nombre.');
  });

  it.each([
    ['ab', true],
    ['abc', false],
    ['a'.repeat(30), false],
    ['a'.repeat(31), true],
    ['con espacio', true],
    ['Mayusculas', false], // se guarda en minúsculas: el contrato no distingue mayúsculas
    ['ñandú', true],
  ])('usuario %j (error=%s)', (username, hasError) => {
    expect(Boolean(validateAccount({ ...valid, username }, 'invite').username)).toBe(hasError);
  });

  it.each([
    ['a'.repeat(9), true],
    ['a'.repeat(10), false],
    ['a'.repeat(128), false],
    ['a'.repeat(129), true],
  ])('contraseña de %i caracteres (error=%s)', (password, hasError) => {
    expect(Boolean(validateAccount({ ...valid, password }, 'invite').password)).toBe(hasError);
  });

  it('exige el código de invitación o el de instalación según el modo', () => {
    expect(validateAccount({ ...valid, code: ' ' }, 'invite').code).toBe('Esta invitación no es válida. Revisa que copiaste el enlace completo o pide otra.');
    expect(validateAccount({ ...valid, code: '' }, 'owner').code).toBe('El código de instalación no es válido. Revísalo con quien administra el servidor.');
  });
});

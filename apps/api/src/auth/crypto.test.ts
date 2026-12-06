import { describe, expect, it } from 'vitest';
import { generateInvitationCode, generateSessionToken, generateTemporaryPassword, safeEqual, sha256 } from './crypto.ts';

describe('crypto', () => {
  it('el token de sesion tiene 32 bytes (43 caracteres base64url) y no se repite', () => {
    const a = generateSessionToken();
    expect(a).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(generateSessionToken()).not.toBe(a);
  });

  it('el codigo de invitacion tiene 128 bits (22 caracteres base64url)', () => {
    expect(generateInvitationCode()).toMatch(/^[A-Za-z0-9_-]{22}$/);
  });

  it('sha256 devuelve 32 bytes deterministas', () => {
    expect(sha256('abc').toString('hex')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });

  it('la clave temporal tiene 16 caracteres sin ambiguos y es distinta cada vez', () => {
    const a = generateTemporaryPassword();
    expect(a).toMatch(/^[A-HJ-NP-Za-km-z2-9]{16}$/);
    expect(generateTemporaryPassword()).not.toBe(a);
  });

  it('safeEqual compara en tiempo constante sin importar el largo', () => {
    expect(safeEqual('secreto', 'secreto')).toBe(true);
    expect(safeEqual('secreto', 'secretO')).toBe(false);
    expect(safeEqual('secreto', 'secreto-mas-largo')).toBe(false);
    expect(safeEqual('', 'a')).toBe(false);
  });
});

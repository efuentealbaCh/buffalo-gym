import { describe, expect, it } from 'vitest';
import { hashPassword, verifyDummyPassword, verifyPassword } from './passwords.ts';

describe('passwords (argon2id)', () => {
  it('guarda un hash argon2id con m=19456 (19 MiB), t=2, p=1 y sin la clave en claro', async () => {
    const hash = await hashPassword('correct horse battery');
    expect(hash).toMatch(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$/);
    expect(hash).not.toContain('correct horse');
  });

  it('verifica la clave correcta y rechaza la incorrecta', async () => {
    const hash = await hashPassword('correct horse battery');
    expect(await verifyPassword(hash, 'correct horse battery')).toBe(true);
    expect(await verifyPassword(hash, 'correct horse batterY')).toBe(false);
  });

  it('un hash corrupto no lanza: simplemente no verifica', async () => {
    expect(await verifyPassword('no-es-un-hash', 'lo-que-sea')).toBe(false);
  });

  it('verifyDummyPassword hace el trabajo de un hash real y devuelve false', async () => {
    expect(await verifyDummyPassword('cualquier cosa')).toBe(false);
  });
});

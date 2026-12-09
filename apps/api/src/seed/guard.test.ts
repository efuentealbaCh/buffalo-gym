import { describe, expect, it } from 'vitest';
import { assertSeedAllowed, isLocalDatabaseUrl, SeedError } from './guard.ts';

const LOCAL = 'postgres://buffalo:x@localhost:5432/buffalo';
const OK_ENV = { DATABASE_URL: LOCAL, SEED_DEMO_PASSWORD: 'una-clave-de-demo-1' };

function codeOf(env: NodeJS.ProcessEnv): string | undefined {
  try {
    assertSeedAllowed(env);
    return undefined;
  } catch (error) {
    return error instanceof SeedError ? error.code : `OTRO:${String(error)}`;
  }
}

describe('isLocalDatabaseUrl', () => {
  it.each([
    'postgres://u:p@localhost:5432/db',
    'postgres://u:p@127.0.0.1:5433/db',
    'postgres://u:p@127.1.2.3/db',
    'postgres://u:p@[::1]:5432/db',
    'postgresql://u:p@LOCALHOST/db',
  ])('acepta %s', (url) => {
    expect(isLocalDatabaseUrl(url)).toBe(true);
  });

  it.each([
    'postgres://u:p@db.neon.tech/db?sslmode=verify-full',
    'postgres://u:p@10.0.0.5/db',
    'postgres://u:p@postgres/db',
    'postgres://u:p@localhost.evil.com/db',
    'postgres://u:p@127.0.0.1.evil.com/db',
    'postgres:///db?host=/var/run/postgresql',
    'no es una url',
    '',
  ])('rechaza %s', (url) => {
    expect(isLocalDatabaseUrl(url)).toBe(false);
  });
});

describe('assertSeedAllowed', () => {
  it('con una base local y una clave valida devuelve la URL y la clave', () => {
    expect(assertSeedAllowed(OK_ENV)).toEqual({ databaseUrl: LOCAL, password: OK_ENV.SEED_DEMO_PASSWORD });
  });

  it('se niega con NODE_ENV=production aunque la base sea local', () => {
    expect(codeOf({ ...OK_ENV, NODE_ENV: 'production' })).toBe('PRODUCTION');
    expect(codeOf({ ...OK_ENV, NODE_ENV: ' Production ' })).toBe('PRODUCTION');
  });

  it('se niega si el host de DATABASE_URL no es local', () => {
    expect(codeOf({ ...OK_ENV, DATABASE_URL: 'postgres://u:p@db.neon.tech/db' })).toBe('REMOTE_DATABASE');
  });

  it('exige DATABASE_URL', () => {
    expect(codeOf({ SEED_DEMO_PASSWORD: OK_ENV.SEED_DEMO_PASSWORD })).toBe('NO_DATABASE_URL');
  });

  it('exige SEED_DEMO_PASSWORD y que cumpla la regla de claves (10 a 128)', () => {
    expect(codeOf({ DATABASE_URL: LOCAL })).toBe('NO_PASSWORD');
    expect(codeOf({ DATABASE_URL: LOCAL, SEED_DEMO_PASSWORD: '' })).toBe('NO_PASSWORD');
    expect(codeOf({ DATABASE_URL: LOCAL, SEED_DEMO_PASSWORD: 'corta' })).toBe('WEAK_PASSWORD');
    expect(codeOf({ DATABASE_URL: LOCAL, SEED_DEMO_PASSWORD: 'x'.repeat(129) })).toBe('WEAK_PASSWORD');
  });

  it('los mensajes de error nunca contienen la clave ni la URL', () => {
    const secret = 'clave-super-secreta-777';
    for (const env of [
      { DATABASE_URL: 'postgres://u:pw-secreta@db.neon.tech/db', SEED_DEMO_PASSWORD: secret },
      { ...OK_ENV, NODE_ENV: 'production', SEED_DEMO_PASSWORD: secret },
      { DATABASE_URL: LOCAL, SEED_DEMO_PASSWORD: 'x'.repeat(5) },
    ]) {
      let message: string | undefined;
      try {
        assertSeedAllowed(env);
      } catch (error) {
        message = (error as Error).message;
      }
      expect(message, 'debia negarse').toBeDefined();
      expect(message).not.toContain(secret);
      expect(message).not.toContain('pw-secreta');
      expect(message).not.toContain('db.neon.tech');
    }
  });
});

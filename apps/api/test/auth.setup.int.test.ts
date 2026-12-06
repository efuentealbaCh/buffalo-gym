import { CURRENT_LEGAL_VERSIONS } from '@app/shared';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ensureAppSettings } from '../src/auth/accounts.ts';
import {
  Client,
  DEVICE,
  LEGAL,
  PASSWORD,
  SETUP_CODE,
  freshDb,
  startApp,
  startPostgres,
  stopPostgres,
  type PgHarness,
  type TestApp,
} from './auth.helpers.ts';

let pg: PgHarness;
let app: TestApp;

beforeAll(async () => {
  pg = await startPostgres();
}, 120_000);
afterAll(() => stopPostgres(pg));
beforeEach(async () => {
  app = await startApp(await freshDb(pg), { defaultMaxAccounts: 7 });
});
afterEach(() => app.close());

describe('app_settings al arrancar', () => {
  it('crea la fila unica con DEFAULT_MAX_ACCOUNTS', async () => {
    const rows = await app.sql`SELECT id, max_accounts FROM app_settings`;
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ id: true, max_accounts: 7 });
  });

  it('es idempotente y no pisa el tope que el dueno ya configuro', async () => {
    await app.sql`UPDATE app_settings SET max_accounts = 12`;
    await ensureAppSettings(app.sql, 7);
    await ensureAppSettings(app.sql, 7);
    const rows = await app.sql`SELECT max_accounts FROM app_settings`;
    expect(rows).toHaveLength(1);
    expect(rows[0]?.max_accounts).toBe(12);
  });
});

describe('GET /auth/status', () => {
  it('pide setup sin usuarios y publica las versiones legales vigentes', async () => {
    const res = await new Client(app).get('/auth/status');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      setupRequired: true,
      legal: { termsVersion: CURRENT_LEGAL_VERSIONS.terms, privacyVersion: CURRENT_LEGAL_VERSIONS.privacy },
    });
  });

  it('deja de pedir setup cuando hay dueno', async () => {
    await new Client(app).setup();
    expect((await new Client(app).get('/auth/status')).body.setupRequired).toBe(false);
  });
});

describe('POST /auth/setup (CA-03)', () => {
  it('crea al dueno con rol owner, sesion y dispositivo (201 + cookie)', async () => {
    const client = new Client(app);
    const res = await client.setup();
    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ username: 'dueno', displayName: 'Dueño', role: 'owner', mustChangePassword: false });
    expect(res.body.deviceId).toMatch(/^[0-9a-f-]{36}$/);
    expect(res.setCookie).toMatch(/^bg_session=/);
    const me = await client.get('/me');
    expect(me.status).toBe(200);
    expect(me.body.user.role).toBe('owner');
    expect(me.body.deviceId).toBe(res.body.deviceId);
  });

  it('guarda la clave como argon2id (nunca en claro) y la declaracion de edad y aceptaciones con version (CA-49)', async () => {
    await new Client(app).setup();
    const [user] = await app.sql`SELECT id, password_hash, adult_declared_at FROM users`;
    expect(user?.password_hash).toMatch(/^\$argon2id\$/);
    expect(user?.password_hash).not.toContain(PASSWORD);
    expect(user?.adult_declared_at).toBeInstanceOf(Date);
    const acceptances = await app.sql`SELECT document, version FROM legal_acceptances WHERE user_id = ${user?.id} ORDER BY document`;
    expect(acceptances.map((a) => ({ ...a }))).toEqual([
      { document: 'privacy', version: CURRENT_LEGAL_VERSIONS.privacy },
      { document: 'terms', version: CURRENT_LEGAL_VERSIONS.terms },
    ]);
  });

  it('guarda el nombre de usuario en minusculas', async () => {
    await new Client(app).setup({ username: 'DueNo.Gym' });
    const [user] = await app.sql`SELECT username FROM users`;
    expect(user?.username).toBe('dueno.gym');
  });

  it('rechaza un codigo de instalacion incorrecto con 403 SETUP_CODE_INVALID y no crea nada', async () => {
    const res = await new Client(app).setup({ setupCode: 'otro-codigo' });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('SETUP_CODE_INVALID');
    expect(await app.sql`SELECT 1 FROM users`).toHaveLength(0);
  });

  it('sin SETUP_CODE en el entorno siempre rechaza', async () => {
    await app.close();
    app = await startApp(app.sql, { setupCode: undefined });
    const res = await new Client(app).setup();
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('SETUP_CODE_INVALID');
  });

  it('responde 409 SETUP_ALREADY_DONE si ya hay usuarios', async () => {
    await new Client(app).setup();
    const res = await new Client(app).setup({ username: 'otro' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('SETUP_ALREADY_DONE');
    expect(await app.sql`SELECT 1 FROM users`).toHaveLength(1);
  });

  it('dos setup simultaneos: solo uno crea al dueno', async () => {
    const results = await Promise.all([new Client(app).setup({ username: 'uno' }), new Client(app).setup({ username: 'dos' })]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(await app.sql`SELECT 1 FROM users WHERE role = 'owner'`).toHaveLength(1);
  });

  it.each([
    ['acceptTerms', false],
    ['acceptPrivacy', false],
    ['adult', false],
  ])('sin marcar %s responde 400 LEGAL_ACCEPTANCE_REQUIRED y no crea la cuenta', async (field, value) => {
    const res = await new Client(app).setup({ legal: { ...LEGAL, [field]: value } });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('LEGAL_ACCEPTANCE_REQUIRED');
    expect(await app.sql`SELECT 1 FROM users`).toHaveLength(0);
  });

  it('exige las versiones vigentes (una version vieja no vale)', async () => {
    const res = await new Client(app).setup({ legal: { ...LEGAL, termsVersion: '0.1' } });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('LEGAL_ACCEPTANCE_REQUIRED');
  });

  it('sin el objeto legal tambien es LEGAL_ACCEPTANCE_REQUIRED', async () => {
    const res = await new Client(app).setup({ legal: undefined });
    expect(res.body.error.code).toBe('LEGAL_ACCEPTANCE_REQUIRED');
  });

  it('un campo mal formado es VALIDATION_FAILED con fieldErrors, aunque el consentimiento falte', async () => {
    const res = await new Client(app).setup({ username: 'x', password: 'corta' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_FAILED');
    expect(Object.keys(res.body.error.details.fieldErrors).sort()).toEqual(['password', 'username']);
    expect(JSON.stringify(res.body)).not.toContain('corta');
  });

  it('la clave de 10 a 128 caracteres: 9 falla, 10 pasa', async () => {
    expect((await new Client(app).setup({ password: '123456789' })).status).toBe(400);
    expect((await new Client(app).setup({ password: '1234567890' })).status).toBe(201);
  });

  it('no registra la clave ni el codigo de instalacion en la respuesta de error', async () => {
    const res = await new Client(app).setup({ setupCode: 'incorrecto-123' });
    expect(JSON.stringify(res.body)).not.toContain('incorrecto-123');
    expect(JSON.stringify(res.body)).not.toContain(SETUP_CODE);
  });

  it('reutiliza el dispositivo si el id declarado es del mismo usuario y crea otro si no existe', async () => {
    const res = await new Client(app).setup({ device: { ...DEVICE, id: '11111111-1111-4111-8111-111111111111', name: 'Mi Pixel' } });
    // El id declarado no existe: se crea uno nuevo, no se adopta el del cliente.
    expect(res.body.deviceId).not.toBe('11111111-1111-4111-8111-111111111111');
    const [device] = await app.sql`SELECT name, form_factor, os FROM devices WHERE id = ${res.body.deviceId}`;
    expect(device).toMatchObject({ name: 'Mi Pixel', form_factor: 'phone', os: 'android' });
  });
});

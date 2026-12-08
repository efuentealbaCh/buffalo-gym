/** Correcciones de la auditoria de seguridad: S-01, S-02, S-06, S-08 y S-11. */
import { pino } from 'pino';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  Client,
  PASSWORD,
  freshDb,
  memberClient,
  ownerClient,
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
afterEach(() => app.close());

const WRONG = 'mala-clave-123';
const OPEN_RATE = { userPerMin: 100_000, ipPerMin: 100_000, authIpPerMin: 100_000 };

async function boot(overrides: Parameters<typeof startApp>[1] = {}, options: Parameters<typeof startApp>[2] = {}): Promise<void> {
  app = await startApp(await freshDb(pg), { rateLimit: OPEN_RATE, ...overrides }, options);
}

const attempts = async () => (await app.sql`SELECT 1 FROM login_attempts`).length;

describe('S-01: las acciones que piden la clave pasan por el freno de ingreso', () => {
  beforeEach(() => boot());

  async function exhaust(client: Client, call: (password: string) => Promise<{ status: number; body: any }>): Promise<void> {
    for (let i = 0; i < 10; i++) expect((await call(WRONG)).status).toBe(401);
    const blocked = await call(PASSWORD);
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe('RATE_LIMITED');
    expect(client.cookie).not.toBeNull();
  }

  it('POST /me/password: tras 10 fallos responde 429 aunque la clave sea la correcta, y la clave no cambia', async () => {
    const owner = await ownerClient(app);
    await exhaust(owner, (p) => owner.post('/me/password', { currentPassword: p, newPassword: 'otra-clave-larga-456' }));
    await app.sql`DELETE FROM login_attempts`; // el ingreso comparte el contador: se limpia para comprobar la clave guardada
    expect((await new Client(app).login('dueno', 'otra-clave-larga-456')).status).toBe(401);
    expect((await new Client(app).login('dueno', PASSWORD)).status).toBe(200);
  });

  it('DELETE /me: tras 10 fallos responde 429 y la cuenta sigue en pie', async () => {
    const owner = await ownerClient(app);
    const ana = await memberClient(app, owner);
    await exhaust(ana, (p) => ana.delete('/me', { password: p }));
    expect(await app.sql`SELECT 1 FROM users WHERE username = 'ana'`).toHaveLength(1);
  });

  it('DELETE /admin/users/:id y traspaso: el dueno tampoco puede adivinar su clave sin freno', async () => {
    const owner = await ownerClient(app);
    const ana = await memberClient(app, owner);
    const anaId = (await ana.get('/me')).body.user.id as string;
    await owner.post(`/admin/users/${anaId}/deactivate`);
    await exhaust(owner, (p) => owner.delete(`/admin/users/${anaId}`, { password: p }));
    expect(await app.sql`SELECT 1 FROM users WHERE id = ${anaId}`).toHaveLength(1);
    // El freno es el mismo: el traspaso ya esta bloqueado por los mismos fallos.
    expect((await owner.post(`/admin/users/${anaId}/transfer-ownership`, { password: PASSWORD })).status).toBe(429);
  });

  it('los fallos de estas acciones y los del ingreso suman en el mismo contador', async () => {
    const owner = await ownerClient(app);
    for (let i = 0; i < 5; i++) await new Client(app).login('dueno', WRONG);
    for (let i = 0; i < 5; i++) await owner.post('/me/password', { currentPassword: WRONG, newPassword: 'otra-clave-larga-456' });
    expect((await new Client(app).login('dueno', PASSWORD)).status).toBe(429);
  });

  it('una verificacion correcta no deja intentos registrados y el noveno fallo aun deja actuar', async () => {
    const owner = await ownerClient(app);
    for (let i = 0; i < 9; i++) await owner.post('/me/password', { currentPassword: WRONG, newPassword: 'otra-clave-larga-456' });
    const ok = await owner.post('/me/password', { currentPassword: PASSWORD, newPassword: 'otra-clave-larga-456' });
    expect(ok.status).toBe(204);
    expect(await attempts()).toBe(9);
  });
});

describe('S-02: el freno aguanta intentos simultaneos', () => {
  beforeEach(() => boot());

  it('30 ingresos fallidos a la vez verifican a lo sumo 10, el resto recibe 429 y no quedan filas de mas', async () => {
    await ownerClient(app);
    const results = await Promise.all(Array.from({ length: 30 }, () => new Client(app).login('dueno', WRONG)));
    const verified = results.filter((r) => r.status === 401).length;
    const blocked = results.filter((r) => r.status === 429).length;
    expect(verified).toBeGreaterThan(0);
    expect(verified).toBeLessThanOrEqual(10);
    expect(verified + blocked).toBe(30);
    expect(await attempts()).toBe(verified); // los bloqueados retiran su intento: no alargan el bloqueo
  });

  it('con la clave correcta entre los simultaneos, nadie pasa del tope y las filas correctas no cuentan', async () => {
    await ownerClient(app);
    const results = await Promise.all(
      Array.from({ length: 30 }, (_, i) => new Client(app).login('dueno', i % 3 === 0 ? PASSWORD : WRONG)),
    );
    const failed = results.filter((r) => r.status === 401).length;
    expect(failed).toBeLessThanOrEqual(10);
    expect(await attempts()).toBe(failed);
  });
});

describe('S-06: el freno por usuario no permite bloquear trivialmente a otra persona', () => {
  beforeEach(() => boot({ trustClientIpHeader: true }));

  const from = (ip: string) => new Client(app, { 'x-client-ip': ip });

  it('10 fallos de una IP ajena bloquean a esa IP para ese usuario, pero la persona sigue entrando desde la suya', async () => {
    await ownerClient(app);
    for (let i = 0; i < 10; i++) await from('198.51.100.9').login('dueno', WRONG);
    expect((await from('198.51.100.9').login('dueno', PASSWORD)).status).toBe(429);
    expect((await from('203.0.113.5').login('dueno', PASSWORD)).status).toBe(200);
  });

  it('el tope por usuario (30 desde varias IP) si bloquea al usuario completo', async () => {
    await ownerClient(app);
    const rows = Array.from({ length: 30 }, (_, i) => ({ username_key: 'dueno', ip: `198.51.100.${(i % 6) + 1}`, attempted_at: app.clock.now }));
    await app.sql`INSERT INTO login_attempts ${app.sql(rows)}`;
    const blocked = await from('203.0.113.77').login('dueno', PASSWORD);
    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers.get('retry-after'))).toBeGreaterThan(0);
  });

  it('29 fallos repartidos no bloquean todavia', async () => {
    await ownerClient(app);
    const rows = Array.from({ length: 29 }, (_, i) => ({ username_key: 'dueno', ip: `198.51.100.${(i % 6) + 1}`, attempted_at: app.clock.now }));
    await app.sql`INSERT INTO login_attempts ${app.sql(rows)}`;
    expect((await from('203.0.113.77').login('dueno', PASSWORD)).status).toBe(200);
  });
});

describe('S-08: el limite por IP agrupa las IPv6 por /64', () => {
  it('rotar dentro del mismo /64 no evade el limite de /auth/*; otro /64 empieza de cero', async () => {
    await boot({ trustClientIpHeader: true, rateLimit: { userPerMin: 60, ipPerMin: 300, authIpPerMin: 3 } });
    const from = (ip: string) => new Client(app, { 'x-client-ip': ip });
    for (let i = 1; i <= 3; i++) expect((await from(`2001:db8:1:2::${i}`).get('/auth/status')).status).toBe(200);
    expect((await from('2001:db8:1:2:aaaa:bbbb:cccc:dddd').get('/auth/status')).status).toBe(429);
    expect((await from('2001:db8:1:3::1').get('/auth/status')).status).toBe(200);
  });
});

describe('S-11: eventos de seguridad en el log, sin secretos', () => {
  it('registra fallos, bloqueos y cambios de clave con huella del usuario, sin claves ni nombres', async () => {
    const lines: string[] = [];
    await boot({}, { logger: pino({ level: 'info' }, { write: (line: string) => void lines.push(line) }) });
    const owner = await ownerClient(app);
    const secretAttempt = 'clave-que-no-debe-salir-9';
    for (let i = 0; i < 10; i++) await new Client(app).login('dueno', secretAttempt);
    await new Client(app).login('dueno', PASSWORD); // bloqueado
    await app.sql`DELETE FROM login_attempts`;
    await owner.post('/me/password', { currentPassword: PASSWORD, newPassword: 'nueva-clave-que-no-debe-salir' });
    const events = lines.map((l) => JSON.parse(l) as Record<string, unknown>).filter((l) => typeof l.event === 'string');
    const names = new Set(events.map((e) => e.event));
    expect(names).toEqual(new Set(['auth.login_failed', 'auth.login_blocked', 'auth.password_changed']));
    expect(events.filter((e) => e.event === 'auth.login_failed')).toHaveLength(10);
    const blocked = events.find((e) => e.event === 'auth.login_blocked');
    expect(blocked).toMatchObject({ action: 'login', retryAfterSeconds: expect.any(Number), userRef: expect.stringMatching(/^[0-9a-f]{12}$/) });
    const all = lines.join('');
    for (const secret of [secretAttempt, PASSWORD, 'nueva-clave-que-no-debe-salir', '"dueno"', 'bg_session=']) expect(all).not.toContain(secret);
  });
});

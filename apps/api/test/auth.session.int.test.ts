import { createHash } from 'node:crypto';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  Client,
  DEVICE,
  ORIGIN,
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

async function boot(overrides: Parameters<typeof startApp>[1] = {}): Promise<void> {
  app = await startApp(await freshDb(pg), overrides);
}
afterEach(() => app.close());

describe('login, sesion y logout (CA-05)', () => {
  beforeEach(() => boot());

  it('ingresa con las credenciales correctas, sin distinguir mayusculas del usuario, y ve su cuenta', async () => {
    await ownerClient(app);
    const device = new Client(app);
    const res = await device.login('DUENO');
    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ username: 'dueno', role: 'owner' });
    expect((await device.get('/me')).body.user.username).toBe('dueno');
  });

  it('cerrar sesion borra la sesion y el dispositivo, y la cookie deja de servir (CA-07)', async () => {
    const owner = await ownerClient(app);
    const stale = owner.cookie;
    expect(await app.sql`SELECT 1 FROM devices`).toHaveLength(1);
    const res = await owner.post('/auth/logout');
    expect(res.status).toBe(204);
    expect(res.setCookie).toMatch(/bg_session=;/);
    expect(await app.sql`SELECT 1 FROM auth_sessions`).toHaveLength(0);
    expect(await app.sql`SELECT 1 FROM devices`).toHaveLength(0);
    const replay = new Client(app);
    replay.cookie = stale;
    expect((await replay.get('/me')).status).toBe(401);
  });

  it('logout sin sesion es idempotente (204)', async () => {
    expect((await new Client(app).post('/auth/logout')).status).toBe(204);
  });

  it('GET /me sin cookie es 401 UNAUTHENTICATED', async () => {
    const res = await new Client(app).get('/me');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('una cookie inventada no abre sesion', async () => {
    const c = new Client(app);
    c.cookie = 'bg_session=inventada';
    expect((await c.get('/me')).status).toBe(401);
  });

  it('cuenta inexistente y clave incorrecta dan exactamente la misma respuesta (no revela si la cuenta existe)', async () => {
    await ownerClient(app);
    const wrongPassword = await new Client(app).login('dueno', 'clave-equivocada');
    const unknownUser = await new Client(app).login('nadie', 'clave-equivocada');
    expect(wrongPassword.status).toBe(401);
    expect(unknownUser.status).toBe(401);
    expect(unknownUser.body).toEqual(wrongPassword.body);
    expect(wrongPassword.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('en un mismo telefono, A cierra sesion y B ingresa: B no recibe nada de A (CA-07)', async () => {
    const owner = await ownerClient(app);
    const ana = await memberClient(app, owner);
    const phone = new Client(app);
    await phone.login('ana');
    await phone.post('/auth/logout');
    await phone.login('dueno');
    const me = await phone.get('/me');
    expect(me.body.user.username).toBe('dueno');
    expect(JSON.stringify(me.body)).not.toContain('ana');
    expect(ana.cookie).not.toBe(phone.cookie);
  });
});

describe('cuenta desactivada', () => {
  beforeEach(() => boot());

  it('con la clave correcta responde 403 ACCOUNT_DISABLED; con una incorrecta, 401 igual que si no existiera', async () => {
    const owner = await ownerClient(app);
    await memberClient(app, owner);
    await app.sql`UPDATE users SET status = 'disabled', disabled_at = now() WHERE username = 'ana'`;
    const right = await new Client(app).login('ana');
    expect(right.status).toBe(403);
    expect(right.body.error.code).toBe('ACCOUNT_DISABLED');
    const wrong = await new Client(app).login('ana', 'clave-equivocada');
    expect(wrong.status).toBe(401);
    expect(wrong.body).toEqual((await new Client(app).login('nadie', 'clave-equivocada')).body);
  });

  it('una sesion previa de una cuenta desactivada deja de servir', async () => {
    const owner = await ownerClient(app);
    const ana = await memberClient(app, owner);
    await app.sql`UPDATE users SET status = 'disabled', disabled_at = now() WHERE username = 'ana'`;
    expect((await ana.get('/me')).status).toBe(401);
  });
});

describe('cookie de sesion (ADR 0004)', () => {
  it('es HttpOnly, SameSite=Lax, Path=/api y con Max-Age de SESSION_TTL_DAYS; sin Secure en http', async () => {
    await boot();
    const res = await new Client(app).setup();
    const cookie = res.setCookie ?? '';
    expect(cookie).toMatch(/^bg_session=[A-Za-z0-9_-]{43};/);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
    expect(cookie).toMatch(/Path=\/api(;|$)/);
    expect(cookie).toMatch(new RegExp(`Max-Age=${180 * 86400}`));
    expect(cookie).not.toMatch(/Secure/i);
  });

  it('lleva Secure cuando PUBLIC_ORIGIN es https', async () => {
    await boot({ cookieSecure: true });
    const res = await new Client(app).setup();
    expect(res.setCookie).toMatch(/Secure/i);
  });

  it('en la base solo esta el SHA-256 del token, nunca el token', async () => {
    await boot();
    const client = new Client(app);
    await client.setup();
    const token = (client.cookie ?? '').replace('bg_session=', '');
    const [row] = await app.sql`SELECT token_hash FROM auth_sessions`;
    expect(Buffer.from(row?.token_hash).toString('hex')).toBe(createHash('sha256').update(token).digest('hex'));
    expect(Buffer.from(row?.token_hash).toString('utf8')).not.toContain(token);
  });

  it('la cuenta no responde con cache (no-store)', async () => {
    await boot();
    const client = await ownerClient(app);
    expect((await client.get('/me')).headers.get('cache-control')).toBe('no-store');
  });
});

describe('vigencia de la sesion', () => {
  beforeEach(() => boot());

  it('caduca a los SESSION_TTL_DAYS y no se puede usar despues', async () => {
    const owner = await ownerClient(app);
    app.clock.now = new Date(app.clock.now.getTime() + 181 * 86_400_000);
    expect((await owner.get('/me')).status).toBe(401);
  });

  it('renueva con ventana deslizante como maximo una vez al dia', async () => {
    const owner = await ownerClient(app);
    const [first] = await app.sql`SELECT expires_at, last_used_at FROM auth_sessions`;
    app.clock.now = new Date(app.clock.now.getTime() + 3_600_000);
    const sameDay = await owner.get('/me');
    expect(sameDay.setCookie).toBeNull();
    const [afterHour] = await app.sql`SELECT expires_at FROM auth_sessions`;
    expect(afterHour?.expires_at.getTime()).toBe(first?.expires_at.getTime());

    app.clock.now = new Date(app.clock.now.getTime() + 30 * 86_400_000);
    const renewed = await owner.get('/me');
    expect(renewed.status).toBe(200);
    expect(renewed.setCookie).toMatch(/^bg_session=/);
    const [later] = await app.sql`SELECT expires_at FROM auth_sessions`;
    expect(later?.expires_at.getTime()).toBe(app.clock.now.getTime() + 180 * 86_400_000);
  });

  it('actualiza last_seen_at del dispositivo como maximo una vez por minuto', async () => {
    const owner = await ownerClient(app);
    const seen = async () => (await app.sql`SELECT last_seen_at FROM devices`)[0]?.last_seen_at.getTime() as number;
    const t0 = seen();
    app.clock.now = new Date(app.clock.now.getTime() + 30_000);
    await owner.get('/me');
    expect(await seen()).toBe(await t0);
    app.clock.now = new Date(app.clock.now.getTime() + 61_000);
    await owner.get('/me');
    expect(await seen()).toBe(app.clock.now.getTime());
  });
});

describe('dispositivos al ingresar (ADR 0011)', () => {
  beforeEach(() => boot({ deviceLimit: 2 }));

  it('reingresar con el id del dispositivo lo reutiliza y reemplaza su sesion', async () => {
    const owner = await ownerClient(app);
    const first = (await owner.get('/me')).body.deviceId;
    const again = new Client(app);
    const res = await again.login('dueno', PASSWORD, { ...DEVICE, id: first });
    expect(res.body.deviceId).toBe(first);
    expect(await app.sql`SELECT 1 FROM devices`).toHaveLength(1);
    expect(await app.sql`SELECT 1 FROM auth_sessions`).toHaveLength(1);
    expect((await owner.get('/me')).status).toBe(401); // la sesion vieja del mismo dispositivo se reemplazo
  });

  it('el id de un dispositivo ajeno no se adopta: se crea uno nuevo', async () => {
    const owner = await ownerClient(app);
    const ana = await memberClient(app, owner);
    const anaDevice = (await ana.get('/me')).body.deviceId;
    const res = await new Client(app).login('dueno', PASSWORD, { ...DEVICE, id: anaDevice });
    expect(res.body.deviceId).not.toBe(anaDevice);
    expect(await app.sql`SELECT user_id FROM devices WHERE id = ${anaDevice}`).toHaveLength(1);
  });

  it('un dispositivo corregido a mano conserva su nombre (CA-70); appMode si se actualiza', async () => {
    const owner = await ownerClient(app);
    const id = (await owner.get('/me')).body.deviceId;
    await app.sql`UPDATE devices SET name = 'Mi tablet', user_corrected = true WHERE id = ${id}`;
    await new Client(app).login('dueno', PASSWORD, { ...DEVICE, id, name: 'Detectado', appMode: 'installed_pwa' });
    const [d] = await app.sql`SELECT name, app_mode FROM devices WHERE id = ${id}`;
    expect(d).toMatchObject({ name: 'Mi tablet', app_mode: 'installed_pwa' });
  });

  it('en el tope borra primero los dispositivos sin sesion (el mas antiguo primero)', async () => {
    const owner = await ownerClient(app);
    const oldestId = (await owner.get('/me')).body.deviceId as string;
    await new Client(app).login('dueno');
    expect(await app.sql`SELECT 1 FROM devices`).toHaveLength(2);
    // El primero queda sin sesion (como tras un restablecimiento de clave).
    await app.sql`DELETE FROM auth_sessions WHERE device_id = (SELECT id FROM devices ORDER BY created_at LIMIT 1)`;
    const third = await new Client(app).login('dueno');
    expect(third.status).toBe(200);
    expect(await app.sql`SELECT 1 FROM devices`).toHaveLength(2);
    expect(await app.sql`SELECT 1 FROM devices WHERE id = ${oldestId}`).toHaveLength(0);
  });

  it('si todos tienen sesion responde 409 DEVICE_LIMIT_REACHED y no crea nada', async () => {
    await ownerClient(app);
    await new Client(app).login('dueno');
    const res = await new Client(app).login('dueno');
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('DEVICE_LIMIT_REACHED');
    expect(await app.sql`SELECT 1 FROM devices`).toHaveLength(2);
  });

  it('el nombre por defecto sale del sistema y el formato cuando el cliente no manda uno', async () => {
    const client = new Client(app);
    await client.setup();
    expect((await app.sql`SELECT name FROM devices`)[0]?.name).toBe('Android · teléfono');
  });
});

describe('freno de ingreso (NF-09, ADR 0005)', () => {
  beforeEach(() => boot());

  async function fail(username: string, times: number, ip?: string): Promise<void> {
    for (let i = 0; i < times; i++) {
      const res = await new Client(app, ip ? { 'x-client-ip': ip } : {}).login(username, 'mala-clave-123');
      expect(res.status).toBe(401);
    }
  }

  it('tras 10 fallos por usuario responde 429 con Retry-After, sin verificar ni con la clave correcta', async () => {
    await ownerClient(app);
    await fail('dueno', 10);
    const blocked = await new Client(app).login('dueno', PASSWORD);
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe('RATE_LIMITED');
    expect(Number(blocked.headers.get('retry-after'))).toBeGreaterThan(0);
    expect(Number(blocked.headers.get('retry-after'))).toBeLessThanOrEqual(900);
    expect(await app.sql`SELECT 1 FROM auth_sessions`).toHaveLength(1); // solo la del setup: el bloqueado no obtuvo sesion
  });

  it('el noveno fallo todavia deja ingresar con la clave correcta', async () => {
    await ownerClient(app);
    await fail('dueno', 9);
    expect((await new Client(app).login('dueno', PASSWORD)).status).toBe(200);
  });

  it('los usuarios inexistentes tambien cuentan (no se distingue de uno real)', async () => {
    await fail('fantasma', 10);
    const blocked = await new Client(app).login('fantasma', 'otra-clave-123');
    expect(blocked.status).toBe(429);
  });

  it('el bloqueo se levanta cuando los intentos salen de la ventana de 15 minutos', async () => {
    await ownerClient(app);
    await fail('dueno', 10);
    app.clock.now = new Date(app.clock.now.getTime() + 16 * 60_000);
    expect((await new Client(app).login('dueno', PASSWORD)).status).toBe(200);
  });

  it('Retry-After dice cuanto falta para que venza el intento que bloquea', async () => {
    await ownerClient(app);
    await fail('dueno', 10);
    app.clock.now = new Date(app.clock.now.getTime() + 10 * 60_000);
    const blocked = await new Client(app).login('dueno', PASSWORD);
    const retry = Number(blocked.headers.get('retry-after'));
    expect(retry).toBeGreaterThan(4 * 60);
    expect(retry).toBeLessThanOrEqual(5 * 60 + 5);
  });

  it('50 fallos desde una IP bloquean esa IP aunque cambie de usuario', async () => {
    const ip = '203.0.113.50';
    const rows = Array.from({ length: 50 }, (_, i) => ({ username_key: `user${i}`, ip, attempted_at: new Date() }));
    await app.sql`INSERT INTO login_attempts ${app.sql(rows)}`;
    const blocked = await new Client(app).login('otra.persona', 'x'.repeat(12));
    // La prueba corre sin proxy: la IP del socket es 127.0.0.1, asi que se fuerza ese valor.
    expect(blocked.status).toBe(401);
    await app.sql`UPDATE login_attempts SET ip = '127.0.0.1'`;
    const nowBlocked = await new Client(app).login('otra.persona', 'x'.repeat(12));
    expect(nowBlocked.status).toBe(429);
    expect(nowBlocked.body.error.code).toBe('RATE_LIMITED');
  });

  it('un ingreso correcto no registra intentos fallidos', async () => {
    await ownerClient(app);
    await new Client(app).login('dueno');
    expect(await app.sql`SELECT 1 FROM login_attempts`).toHaveLength(0);
  });

  it('un fallo no guarda la clave probada', async () => {
    await ownerClient(app);
    await new Client(app).login('dueno', 'clave-secreta-probada');
    const rows = await app.sql`SELECT * FROM login_attempts`;
    expect(JSON.stringify(rows)).not.toContain('clave-secreta-probada');
    expect(rows).toHaveLength(1);
  });
});

describe('limite de peticiones (NF-09)', () => {
  it('rutas publicas de /auth/*: la peticion 21 por IP en un minuto es 429 con Retry-After', async () => {
    await boot({ rateLimit: { userPerMin: 60, ipPerMin: 300, authIpPerMin: 3 } });
    const c = new Client(app);
    for (let i = 0; i < 3; i++) expect((await c.get('/auth/status')).status).toBe(200);
    const res = await c.get('/auth/status');
    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe('RATE_LIMITED');
    expect(Number(res.headers.get('retry-after'))).toBeGreaterThan(0);
    app.clock.now = new Date(app.clock.now.getTime() + 61_000);
    expect((await c.get('/auth/status')).status).toBe(200);
  });

  it('el limite de /auth/* no afecta a las rutas con sesion', async () => {
    await boot({ rateLimit: { userPerMin: 60, ipPerMin: 300, authIpPerMin: 2 } });
    const owner = await ownerClient(app);
    for (let i = 0; i < 5; i++) expect((await owner.get('/me')).status).toBe(200);
  });

  it('por usuario con sesion: se corta al exceder y otro usuario no se ve afectado', async () => {
    await boot({ rateLimit: { userPerMin: 5, ipPerMin: 300, authIpPerMin: 20 } });
    const owner = await ownerClient(app);
    const ana = await memberClient(app, owner); // la invitacion ya cuenta como 1 peticion del dueno
    for (let i = 0; i < 4; i++) expect((await owner.get('/me')).status).toBe(200);
    const limited = await owner.get('/me');
    expect(limited.status).toBe(429);
    expect(limited.body.error.code).toBe('RATE_LIMITED');
    expect((await ana.get('/me')).status).toBe(200);
  });

  it('por IP en cualquier ruta', async () => {
    await boot({ rateLimit: { userPerMin: 60, ipPerMin: 3, authIpPerMin: 20 } });
    const c = new Client(app);
    for (let i = 0; i < 3; i++) await c.get('/me');
    expect((await c.get('/me')).status).toBe(429);
  });

  it('GET /api/healthz no cuenta ni se limita', async () => {
    await boot({ rateLimit: { userPerMin: 60, ipPerMin: 1, authIpPerMin: 20 } });
    for (let i = 0; i < 5; i++) expect((await fetch(`${app.base}/api/healthz`)).status).toBe(200);
  });
});

describe('CSRF y proxy (ADR 0004)', () => {
  beforeEach(() => boot());

  it('un POST con otro Origin no ejecuta nada: 403 ORIGIN_NOT_ALLOWED', async () => {
    expect((await new Client(app).setup()).status).toBe(201);
    const evil = new Client(app);
    const attempt = await evil.request('POST', '/auth/login', {
      origin: 'https://evil.example.com',
      body: { username: 'dueno', password: PASSWORD, device: DEVICE },
    });
    expect(attempt.status).toBe(403);
    expect(attempt.body.error.code).toBe('ORIGIN_NOT_ALLOWED');
    expect(await app.sql`SELECT 1 FROM auth_sessions`).toHaveLength(1); // solo la del setup
  });

  it('un cierre de sesion cross-site (sin Origin valido) no borra la sesion', async () => {
    const owner = await ownerClient(app);
    const res = await owner.request('POST', '/auth/logout', { origin: 'https://evil.example.com', body: {} });
    expect(res.status).toBe(403);
    expect((await owner.get('/me')).status).toBe(200);
  });

  it('un POST de formulario (text/plain o urlencoded) con el Origin correcto tampoco pasa', async () => {
    const owner = await ownerClient(app);
    const res = await owner.request('POST', '/auth/logout', { contentType: 'application/x-www-form-urlencoded', body: 'a=1', origin: ORIGIN });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('ORIGIN_NOT_ALLOWED');
  });

  it('en produccion rechaza lo que no trae X-Proxy-Secret, salvo healthz', async () => {
    await app.close();
    await boot({ proxySecret: 'secreto-del-proxy-1234', trustClientIpHeader: true });
    expect((await fetch(`${app.base}/api/healthz`)).status).toBe(200);
    expect((await fetch(`${app.base}/api/auth/status`)).status).toBe(403);
    const ok = await fetch(`${app.base}/api/auth/status`, { headers: { 'x-proxy-secret': 'secreto-del-proxy-1234' } });
    expect(ok.status).toBe(200);
  });
});

describe('must_change_password (CA-47)', () => {
  beforeEach(() => boot());

  async function memberWithTemp(): Promise<{ owner: Client; ana: Client; temp: string }> {
    const owner = await ownerClient(app);
    const ana = await memberClient(app, owner);
    const anaId = (await app.sql`SELECT id FROM users WHERE username = 'ana'`)[0]?.id as string;
    const res = await owner.post(`/admin/users/${anaId}/reset-password`, { password: PASSWORD });
    return { owner, ana, temp: res.body.temporaryPassword };
  }

  it('toda ruta salvo GET /me, POST /me/password y POST /auth/logout responde 403 PASSWORD_CHANGE_REQUIRED', async () => {
    const { temp } = await memberWithTemp();
    const ana = new Client(app);
    const login = await ana.login('ana', temp);
    expect(login.status).toBe(200);
    expect(login.body.user.mustChangePassword).toBe(true);

    expect((await ana.get('/me')).status).toBe(200);
    for (const [method, path] of [
      ['PATCH', '/me'],
      ['POST', '/me/legal/accept'],
      ['DELETE', '/me'],
      ['GET', '/admin/users'],
    ] as const) {
      const res = await ana.request(method, path, method === 'GET' ? {} : { body: {} });
      expect(res.status, `${method} ${path}`).toBe(403);
      expect(res.body.error.code, `${method} ${path}`).toBe('PASSWORD_CHANGE_REQUIRED');
    }
    expect((await ana.post('/auth/logout')).status).toBe(204);
  });

  it('cambiar la clave quita la marca, revoca las demas sesiones y conserva la actual', async () => {
    const { temp } = await memberWithTemp();
    const phone = new Client(app);
    await phone.login('ana', temp);
    const tablet = new Client(app);
    await tablet.login('ana', temp);
    const res = await phone.post('/me/password', { currentPassword: temp, newPassword: 'nueva-clave-segura-1' });
    expect(res.status).toBe(204);
    expect((await phone.get('/me')).body.user.mustChangePassword).toBe(false);
    expect((await tablet.get('/me')).status).toBe(401);
    expect((await new Client(app).login('ana', temp)).status).toBe(401);
    expect((await new Client(app).login('ana', 'nueva-clave-segura-1')).status).toBe(200);
    expect(await app.sql`SELECT 1 FROM devices d JOIN users u ON u.id = d.user_id WHERE u.username = 'ana'`).toHaveLength(4); // registro, telefono, tablet y el ingreso final
  });

  it('con la clave actual incorrecta responde 401 INVALID_CREDENTIALS y no cambia nada', async () => {
    const owner = await ownerClient(app);
    const res = await owner.post('/me/password', { currentPassword: 'no-es-la-clave', newPassword: 'nueva-clave-segura-1' });
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
    expect((await new Client(app).login('dueno', PASSWORD)).status).toBe(200);
  });

  it('la clave nueva respeta 10 a 128 caracteres', async () => {
    const owner = await ownerClient(app);
    const res = await owner.post('/me/password', { currentPassword: PASSWORD, newPassword: 'corta' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_FAILED');
  });
});

describe('cuenta propia: /me', () => {
  beforeEach(() => boot());

  it('GET /me trae limites y estado legal; pending=false si acepto las versiones vigentes', async () => {
    const owner = await ownerClient(app);
    const me = await owner.get('/me');
    expect(me.body.limits).toEqual({ customExercises: 200, routines: 100, noteChars: 1000 });
    expect(me.body.legal.pending).toBe(false);
  });

  it('pending=true cuando las versiones aceptadas ya no son las vigentes, y POST /me/legal/accept lo resuelve', async () => {
    const owner = await ownerClient(app);
    await app.sql`UPDATE legal_acceptances SET version = '0.9-vieja'`;
    expect((await owner.get('/me')).body.legal.pending).toBe(true);
    const { CURRENT_LEGAL_VERSIONS } = await import('@app/shared');
    const stale = await owner.post('/me/legal/accept', { termsVersion: '0.5', privacyVersion: '0.5' });
    expect(stale.status).toBe(409);
    expect(stale.body.error.code).toBe('LEGAL_VERSION_MISMATCH');
    const ok = await owner.post('/me/legal/accept', {
      termsVersion: CURRENT_LEGAL_VERSIONS.terms,
      privacyVersion: CURRENT_LEGAL_VERSIONS.privacy,
    });
    expect(ok.status).toBe(204);
    expect((await owner.get('/me')).body.legal.pending).toBe(false);
  });

  it('PATCH /me cambia solo el nombre visible', async () => {
    const owner = await ownerClient(app);
    const res = await owner.patch('/me', { displayName: 'Jefe' });
    expect(res.body.user).toMatchObject({ displayName: 'Jefe', username: 'dueno' });
    expect((await owner.patch('/me', { displayName: '' })).status).toBe(400);
  });

  it('DELETE /me borra todo lo de la persona y su sesion deja de servir', async () => {
    const owner = await ownerClient(app);
    const ana = await memberClient(app, owner);
    const bad = await ana.delete('/me', { password: 'no-es' });
    expect(bad.status).toBe(401);
    expect(bad.body.error.code).toBe('INVALID_CREDENTIALS');
    expect((await ana.delete('/me', { password: PASSWORD })).status).toBe(204);
    expect(await app.sql`SELECT 1 FROM users WHERE username = 'ana'`).toHaveLength(0);
    expect(await app.sql`SELECT 1 FROM devices d JOIN users u ON u.id = d.user_id WHERE u.username = 'ana'`).toHaveLength(0);
    expect((await ana.get('/me')).status).toBe(401);
  });

  it('el dueno con otros usuarios no puede borrarse: 409 OWNER_TRANSFER_REQUIRED (CA-45)', async () => {
    const owner = await ownerClient(app);
    await memberClient(app, owner);
    const res = await owner.delete('/me', { password: PASSWORD });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('OWNER_TRANSFER_REQUIRED');
    expect(await app.sql`SELECT 1 FROM users WHERE role = 'owner'`).toHaveLength(1);
  });

  it('el dueno unico si puede borrarse y la base vuelve al arranque con SETUP_CODE', async () => {
    const owner = await ownerClient(app);
    expect((await owner.delete('/me', { password: PASSWORD })).status).toBe(204);
    expect((await new Client(app).get('/auth/status')).body.setupRequired).toBe(true);
  });

  it('un cuerpo que no es JSON valido es 400 VALIDATION_FAILED, no 500', async () => {
    const res = await new Client(app).request('POST', '/auth/login', { body: '{no-es-json' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_FAILED');
  });
});

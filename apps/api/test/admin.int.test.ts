import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { lockAccountTermination } from '../src/admin/connections.ts';
import {
  Client,
  PASSWORD,
  freshDb,
  memberClient,
  newInvitation,
  ownerClient,
  startApp,
  startPostgres,
  stopPostgres,
  type PgHarness,
  type TestApp,
} from './auth.helpers.ts';

let pg: PgHarness;
let app: TestApp;
let owner: Client;
let ana: Client;
let anaId: string;
let ownerId: string;

beforeAll(async () => {
  pg = await startPostgres();
}, 120_000);
afterAll(() => stopPostgres(pg));

beforeEach(async () => {
  app = await startApp(await freshDb(pg));
  owner = await ownerClient(app);
  ana = await memberClient(app, owner);
  anaId = (await app.sql`SELECT id FROM users WHERE username = 'ana'`)[0]?.id as string;
  ownerId = (await app.sql`SELECT id FROM users WHERE username = 'dueno'`)[0]?.id as string;
});
afterEach(() => app.close());

const snapshot = async () => JSON.stringify([
  await app.sql`SELECT id, role, status, password_hash, must_change_password FROM users ORDER BY id`,
  await app.sql`SELECT id, used_at, revoked_at FROM invitations ORDER BY id`,
  await app.sql`SELECT max_accounts FROM app_settings`,
  await app.sql`SELECT count(*)::int AS n FROM auth_sessions`,
]);

describe('matriz de miembro contra rutas de dueno (CA-45)', () => {
  it('un miembro recibe 403 FORBIDDEN en cada ruta de dueno y nada cambia', async () => {
    const { code, id } = await newInvitation(owner);
    const before = await snapshot();
    const routes: [string, string, unknown?][] = [
      ['GET', '/admin/users'],
      ['GET', '/admin/settings'],
      ['PATCH', '/admin/settings', { maxAccounts: 20 }],
      ['POST', `/admin/users/${ownerId}/reset-password`, { password: PASSWORD }],
      ['POST', `/admin/users/${ownerId}/deactivate`],
      ['POST', `/admin/users/${ownerId}/reactivate`],
      ['DELETE', `/admin/users/${ownerId}`, { password: PASSWORD }],
      ['POST', `/admin/users/${ownerId}/transfer-ownership`, { password: PASSWORD }],
      ['POST', '/invitations', {}],
      ['GET', '/invitations'],
      ['DELETE', `/invitations/${id}`],
    ];
    for (const [method, path, body] of routes) {
      const res = await ana.request(method, path, method === 'GET' ? {} : { body: body ?? {} });
      expect(res.status, `${method} ${path}`).toBe(403);
      expect(res.body.error.code, `${method} ${path}`).toBe('FORBIDDEN');
    }
    expect(await snapshot()).toBe(before);
    // la invitacion sigue valiendo
    expect((await new Client(app).register(code, { username: 'berta' })).status).toBe(201);
  });

  it('sin sesion, las rutas de dueno son 401 UNAUTHENTICATED', async () => {
    const anon = new Client(app);
    for (const path of ['/admin/users', '/admin/settings', '/invitations']) {
      const res = await anon.get(path);
      expect(res.status, path).toBe(401);
    }
    expect((await anon.post('/invitations')).status).toBe(401);
  });
});

describe('GET /admin/users (CA-46)', () => {
  it('lista usuario, nombre, rol, estado, alta y dispositivos, sin ningun dato de entrenamiento', async () => {
    await new Client(app).login('ana'); // segundo dispositivo de Ana
    await app.sql`
      INSERT INTO workouts (id, user_id, started_at, status, client_updated_at)
      VALUES ('22222222-2222-4222-8222-222222222222', ${anaId}, now(), 'active', now())`;
    const res = await owner.get('/admin/users');
    expect(res.status).toBe(200);
    const byName = Object.fromEntries(res.body.map((u: { username: string }) => [u.username, u]));
    expect(byName.ana).toMatchObject({ id: anaId, displayName: 'Ana', role: 'member', status: 'active', deviceCount: 2 });
    expect(byName.ana.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(byName.dueno).toMatchObject({ role: 'owner', deviceCount: 1 });
    expect(Object.keys(byName.ana).sort()).toEqual(['createdAt', 'deviceCount', 'displayName', 'id', 'role', 'status', 'username']);
    expect(JSON.stringify(res.body)).not.toMatch(/workout|password|hash|22222222/i);
  });
});

describe('ajustes y tope de cuentas (CA-43)', () => {
  it('GET /admin/settings trae el tope, las activas, las pendientes y los limites', async () => {
    await newInvitation(owner);
    const res = await owner.get('/admin/settings');
    expect(res.body).toEqual({
      maxAccounts: 10,
      activeAccounts: 2,
      pendingInvitations: 1,
      limits: { customExercises: 200, routines: 100, noteChars: 1000, pendingInvitations: 5 },
    });
  });

  it('PATCH cambia el tope de 1 a 50 y lo persiste', async () => {
    expect((await owner.patch('/admin/settings', { maxAccounts: 12 })).body).toEqual({ maxAccounts: 12 });
    expect((await owner.get('/admin/settings')).body.maxAccounts).toBe(12);
    expect((await app.sql`SELECT max_accounts, updated_by FROM app_settings`)[0]).toMatchObject({ max_accounts: 12, updated_by: ownerId });
    expect((await owner.patch('/admin/settings', { maxAccounts: 50 })).status).toBe(200);
    expect((await owner.patch('/admin/settings', { maxAccounts: 1 })).status).toBe(200);
  });

  it.each([0, 51, 1.5, '12', null])('rechaza maxAccounts=%s con VALIDATION_FAILED', async (value) => {
    const res = await owner.patch('/admin/settings', { maxAccounts: value });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_FAILED');
    expect((await owner.get('/admin/settings')).body.maxAccounts).toBe(10);
  });

  it('bajar el tope por debajo de las activas no borra cuentas, pero bloquea las nuevas', async () => {
    await owner.patch('/admin/settings', { maxAccounts: 1 });
    expect((await app.sql`SELECT 1 FROM users WHERE status = 'active'`)).toHaveLength(2);
    expect((await owner.post('/invitations')).body.error.code).toBe('ACCOUNT_LIMIT_REACHED');
  });
});

describe('restablecer contrasena (CA-47)', () => {
  it('devuelve una clave temporal de 16 caracteres, cierra las sesiones de la persona y le exige cambiarla', async () => {
    const phone = new Client(app);
    await phone.login('ana');
    const res = await owner.post(`/admin/users/${anaId}/reset-password`, { password: PASSWORD });
    expect(res.status).toBe(200);
    expect(res.body.temporaryPassword).toMatch(/^[A-Za-z0-9]{16}$/);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect((await ana.get('/me')).status).toBe(401);
    expect((await phone.get('/me')).status).toBe(401);
    expect((await new Client(app).login('ana', PASSWORD)).status).toBe(401); // la clave anterior ya no sirve
    const again = await new Client(app).login('ana', res.body.temporaryPassword);
    expect(again.status).toBe(200);
    expect(again.body.user.mustChangePassword).toBe(true);
    // los dispositivos se conservan
    expect((await app.sql`SELECT 1 FROM devices WHERE user_id = ${anaId}`).length).toBeGreaterThanOrEqual(2);
  });

  it('la clave temporal no queda en claro en la base y cada restablecimiento da una distinta', async () => {
    const a = (await owner.post(`/admin/users/${anaId}/reset-password`, { password: PASSWORD })).body.temporaryPassword;
    const b = (await owner.post(`/admin/users/${anaId}/reset-password`, { password: PASSWORD })).body.temporaryPassword;
    expect(a).not.toBe(b);
    const [u] = await app.sql`SELECT password_hash FROM users WHERE id = ${anaId}`;
    expect(u?.password_hash).toMatch(/^\$argon2id\$/);
    expect(u?.password_hash).not.toContain(b);
  });

  it('exige la clave del dueno (S-07): sin clave es 400, incorrecta es 401 INVALID_CREDENTIALS, y no cambia nada', async () => {
    const before = await snapshot();
    const missing = await owner.post(`/admin/users/${anaId}/reset-password`, {});
    expect(missing.status).toBe(400);
    expect(missing.body.error.code).toBe('VALIDATION_FAILED');
    const empty = await owner.post(`/admin/users/${anaId}/reset-password`, { password: '' });
    expect(empty.status).toBe(400);
    const bad = await owner.post(`/admin/users/${anaId}/reset-password`, { password: 'clave-equivocada' });
    expect(bad.status).toBe(401);
    expect(bad.body.error.code).toBe('INVALID_CREDENTIALS');
    expect(bad.body.temporaryPassword).toBeUndefined();
    expect(await snapshot()).toBe(before);
    expect((await ana.get('/me')).status).toBe(200); // su sesion sigue viva
    expect((await new Client(app).login('ana', PASSWORD)).status).toBe(200);
  });

  it('con la clave correcta restablece; sobre si mismo con clave correcta sigue siendo 403 FORBIDDEN', async () => {
    const self = await owner.post(`/admin/users/${ownerId}/reset-password`, { password: PASSWORD });
    expect(self.status).toBe(403);
    expect(self.body.error.code).toBe('FORBIDDEN');
    expect((await owner.post(`/admin/users/${anaId}/reset-password`, { password: PASSWORD })).status).toBe(200);
  });

  it('el freno de intentos es el compartido: tras 10 fallos responde 429 aunque la clave sea correcta y no restablece', async () => {
    for (let i = 0; i < 10; i++) {
      expect((await owner.post(`/admin/users/${anaId}/reset-password`, { password: 'clave-equivocada' })).status).toBe(401);
    }
    const before = await snapshot();
    const blocked = await owner.post(`/admin/users/${anaId}/reset-password`, { password: PASSWORD });
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe('RATE_LIMITED');
    expect(await snapshot()).toBe(before);
    // los mismos fallos bloquean tambien el traspaso (mismo contador)
    expect((await owner.post(`/admin/users/${anaId}/transfer-ownership`, { password: PASSWORD })).status).toBe(429);
  });

  it('un dueno recien traspasado ya no puede restablecer (rol revalidado) ni al nuevo dueno', async () => {
    expect((await owner.post(`/admin/users/${anaId}/transfer-ownership`, { password: PASSWORD })).status).toBe(204);
    const res = await owner.post(`/admin/users/${anaId}/reset-password`, { password: PASSWORD });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('sobre si mismo es 403 FORBIDDEN y sobre un id inexistente 404 NOT_FOUND', async () => {
    const self = await owner.post(`/admin/users/${ownerId}/reset-password`, { password: PASSWORD });
    expect(self.status).toBe(403);
    expect(self.body.error.code).toBe('FORBIDDEN');
    expect((await owner.post('/admin/users/00000000-0000-4000-8000-000000000000/reset-password', { password: PASSWORD })).status).toBe(404);
    expect((await new Client(app).login('dueno', PASSWORD)).status).toBe(200);
  });
});

describe('desactivar y reactivar (CA-47)', () => {
  it('desactivar cierra sesiones y conexiones, conserva los datos y evita el ingreso', async () => {
    const [a, b] = anaId < ownerId ? [anaId, ownerId] : [ownerId, anaId];
    await app.sql`INSERT INTO connections (user_a, user_b, requested_by, status, accepted_at) VALUES (${a}, ${b}, ${anaId}, 'active', now())`;
    await app.sql`
      INSERT INTO workouts (id, user_id, started_at, status, client_updated_at)
      VALUES ('22222222-2222-4222-8222-222222222222', ${anaId}, now(), 'active', now())`;
    expect((await owner.post(`/admin/users/${anaId}/deactivate`)).status).toBe(204);
    expect((await ana.get('/me')).status).toBe(401);
    expect(await app.sql`SELECT 1 FROM auth_sessions WHERE user_id = ${anaId}`).toHaveLength(0);
    expect(await app.sql`SELECT 1 FROM workouts WHERE user_id = ${anaId}`).toHaveLength(1);
    expect(await app.sql`SELECT 1 FROM connections`).toHaveLength(0);
    // la contraparte recibe el aviso neutro (ADR 0009)
    expect((await app.sql`SELECT user_id, counterpart_id, event FROM share_events`)[0]).toMatchObject({
      user_id: ownerId,
      counterpart_id: anaId,
      event: 'connection_ended',
    });
    const login = await new Client(app).login('ana');
    expect(login.status).toBe(403);
    expect(login.body.error.code).toBe('ACCOUNT_DISABLED');
    expect((await app.sql`SELECT status, disabled_at FROM users WHERE id = ${anaId}`)[0]?.disabled_at).toBeInstanceOf(Date);
  });

  it('desactivar al dueno (a si mismo) es 403 FORBIDDEN; a un id inexistente, 404; repetir es idempotente', async () => {
    expect((await owner.post(`/admin/users/${ownerId}/deactivate`)).status).toBe(403);
    expect((await owner.post('/admin/users/00000000-0000-4000-8000-000000000000/deactivate')).status).toBe(404);
    expect((await owner.post(`/admin/users/${anaId}/deactivate`)).status).toBe(204);
    expect((await owner.post(`/admin/users/${anaId}/deactivate`)).status).toBe(204);
  });

  it('reactivar permite ingresar de nuevo con la misma clave y los mismos datos', async () => {
    await owner.post(`/admin/users/${anaId}/deactivate`);
    expect((await owner.post(`/admin/users/${anaId}/reactivate`)).status).toBe(204);
    expect((await new Client(app).login('ana')).status).toBe(200);
    expect((await app.sql`SELECT disabled_at FROM users WHERE id = ${anaId}`)[0]?.disabled_at).toBeNull();
  });

  it('reactivar comprueba el tope: 409 ACCOUNT_LIMIT_REACHED si no hay cupo', async () => {
    await owner.post(`/admin/users/${anaId}/deactivate`);
    await owner.patch('/admin/settings', { maxAccounts: 1 });
    const res = await owner.post(`/admin/users/${anaId}/reactivate`);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('ACCOUNT_LIMIT_REACHED');
    expect((await app.sql`SELECT status FROM users WHERE id = ${anaId}`)[0]?.status).toBe('disabled');
  });
});

describe('borrar una cuenta desactivada (CA-47, CA-37)', () => {
  it('solo si esta desactivada: una activa es 409 ACCOUNT_NOT_DISABLED', async () => {
    const res = await owner.delete(`/admin/users/${anaId}`, { password: PASSWORD });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('ACCOUNT_NOT_DISABLED');
    expect(await app.sql`SELECT 1 FROM users WHERE id = ${anaId}`).toHaveLength(1);
  });

  it('exige la contrasena del dueno: incorrecta es 401 INVALID_CREDENTIALS y no borra', async () => {
    await owner.post(`/admin/users/${anaId}/deactivate`);
    const res = await owner.delete(`/admin/users/${anaId}`, { password: 'clave-equivocada' });
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
    expect(await app.sql`SELECT 1 FROM users WHERE id = ${anaId}`).toHaveLength(1);
  });

  it('con la clave correcta borra todo lo de la persona en cascada', async () => {
    await app.sql`
      INSERT INTO workouts (id, user_id, started_at, status, client_updated_at)
      VALUES ('22222222-2222-4222-8222-222222222222', ${anaId}, now(), 'active', now())`;
    await owner.post(`/admin/users/${anaId}/deactivate`);
    expect((await owner.delete(`/admin/users/${anaId}`, { password: PASSWORD })).status).toBe(204);
    expect(await app.sql`SELECT 1 FROM users WHERE id = ${anaId}`).toHaveLength(0);
    expect(await app.sql`SELECT 1 FROM workouts WHERE user_id = ${anaId}`).toHaveLength(0);
    expect(await app.sql`SELECT 1 FROM devices WHERE user_id = ${anaId}`).toHaveLength(0);
  });

  it('el id inexistente es 404 y borrarse a si mismo, 403', async () => {
    expect((await owner.delete('/admin/users/00000000-0000-4000-8000-000000000000', { password: PASSWORD })).status).toBe(404);
    expect((await owner.delete(`/admin/users/${ownerId}`, { password: PASSWORD })).status).toBe(403);
  });
});

describe('traspaso de propiedad (CA-45)', () => {
  it('exige la contrasena y cambia los dos roles; el dueno anterior pierde acceso a las rutas de dueno', async () => {
    const bad = await owner.post(`/admin/users/${anaId}/transfer-ownership`, { password: 'incorrecta-123' });
    expect(bad.status).toBe(401);
    expect(bad.body.error.code).toBe('INVALID_CREDENTIALS');
    expect((await app.sql`SELECT role FROM users WHERE id = ${anaId}`)[0]?.role).toBe('member');

    expect((await owner.post(`/admin/users/${anaId}/transfer-ownership`, { password: PASSWORD })).status).toBe(204);
    expect((await app.sql`SELECT username, role FROM users ORDER BY username`).map((r) => ({ ...r }))).toEqual([
      { username: 'ana', role: 'owner' },
      { username: 'dueno', role: 'member' },
    ]);
    expect((await owner.get('/admin/users')).status).toBe(403);
    expect((await ana.get('/admin/users')).status).toBe(200);
  });

  it('a una cuenta desactivada responde 409 ACCOUNT_DISABLED y nada cambia', async () => {
    await owner.post(`/admin/users/${anaId}/deactivate`);
    const res = await owner.post(`/admin/users/${anaId}/transfer-ownership`, { password: PASSWORD });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('ACCOUNT_DISABLED');
    expect((await app.sql`SELECT role FROM users WHERE username = 'dueno'`)[0]?.role).toBe('owner');
  });

  it('tras el traspaso el antiguo dueno ya puede borrar su cuenta si el nuevo es el unico dueno', async () => {
    await owner.post(`/admin/users/${anaId}/transfer-ownership`, { password: PASSWORD });
    // el antiguo dueno ahora es miembro: DELETE /me no exige traspaso
    expect((await owner.delete('/me', { password: PASSWORD })).status).toBe(204);
  });

  it('las invitaciones pendientes siguen valiendo y las ve el nuevo dueno (AQ-22)', async () => {
    const { code } = await newInvitation(owner);
    await owner.post(`/admin/users/${anaId}/transfer-ownership`, { password: PASSWORD });
    const pending = ((await ana.get('/invitations')).body as { status: string }[]).filter((i) => i.status === 'pending');
    expect(pending).toHaveLength(1);
    expect((await new Client(app).register(code, { username: 'berta' })).status).toBe(201);
  });

  it('dos traspasos simultaneos: uno gana y el otro es 403 FORBIDDEN, nunca 500', async () => {
    const berta = await memberClient(app, owner, 'berta', 'Berta');
    expect(berta.cookie).not.toBeNull();
    const bertaId = (await app.sql`SELECT id FROM users WHERE username = 'berta'`)[0]?.id as string;
    // Se retiene la fila del dueno hasta que ambas peticiones esten esperando: llegan juntas a la carrera.
    let release!: () => void;
    const released = new Promise<void>((resolve) => (release = resolve));
    let locked!: () => void;
    const hasLock = new Promise<void>((resolve) => (locked = resolve));
    const holder = app.sql.begin(async (tx) => {
      await tx`SELECT id FROM users WHERE id = ${ownerId} FOR UPDATE`;
      locked();
      await released;
    });
    await hasLock;
    const first = owner.post(`/admin/users/${anaId}/transfer-ownership`, { password: PASSWORD });
    const second = owner.post(`/admin/users/${bertaId}/transfer-ownership`, { password: PASSWORD });
    const deadline = Date.now() + 8000;
    let waiting = 0;
    while (Date.now() < deadline && waiting < 2) {
      waiting = (await app.sql`SELECT count(*)::int AS n FROM pg_stat_activity WHERE wait_event_type = 'Lock'`)[0]?.n as number;
      await new Promise((r) => setTimeout(r, 25));
    }
    release();
    await holder;
    expect(waiting).toBe(2);
    const results = await Promise.all([first, second]);
    expect(results.map((r) => r.status).sort()).toEqual([204, 403]);
    expect(results.find((r) => r.status === 403)?.body.error.code).toBe('FORBIDDEN');
    expect(await app.sql`SELECT 1 FROM users WHERE role = 'owner'`).toHaveLength(1);
  });

  it('si recibe el rol mientras borra su cuenta, DELETE /me usa el rol vigente: 409 y nunca queda sin dueno', async () => {
    // Se retiene el candado de terminacion de cuentas: el traspaso llega primero y queda en cola; el
    // borrado lee la cuenta (aun miembro) y verifica la clave antes de quedar en cola detras de el.
    let release!: () => void;
    const released = new Promise<void>((resolve) => (release = resolve));
    let locked!: () => void;
    const hasLock = new Promise<void>((resolve) => (locked = resolve));
    const holder = app.sql.begin(async (tx) => {
      await lockAccountTermination(tx);
      locked();
      await released;
    });
    await hasLock;
    const waitingFor = async (n: number) => {
      const deadline = Date.now() + 8000;
      while (Date.now() < deadline) {
        if (((await app.sql`SELECT count(*)::int AS n FROM pg_stat_activity WHERE wait_event_type = 'Lock'`)[0]?.n as number) >= n) return;
        await new Promise((r) => setTimeout(r, 25));
      }
      throw new Error(`no quedaron ${n} peticiones esperando`);
    };
    const transfer = owner.post(`/admin/users/${anaId}/transfer-ownership`, { password: PASSWORD });
    await waitingFor(1);
    const deleting = ana.delete('/me', { password: PASSWORD });
    await waitingFor(2);
    release();
    await holder;
    expect((await transfer).status).toBe(204);
    const res = await deleting;
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('OWNER_TRANSFER_REQUIRED');
    expect((await app.sql`SELECT username FROM users WHERE role = 'owner'`).map((r) => r.username)).toEqual(['ana']);
  });

  it('traspasarse a si mismo es 403 FORBIDDEN', async () => {
    expect((await owner.post(`/admin/users/${ownerId}/transfer-ownership`, { password: PASSWORD })).status).toBe(403);
  });
});

describe('borrar la propia cuenta termina las conexiones con aviso (CA-58)', () => {
  it('la contraparte queda con connection_ended y sin nombre ("una persona")', async () => {
    const [a, b] = anaId < ownerId ? [anaId, ownerId] : [ownerId, anaId];
    await app.sql`INSERT INTO connections (user_a, user_b, requested_by, status, accepted_at) VALUES (${a}, ${b}, ${anaId}, 'active', now())`;
    expect((await ana.delete('/me', { password: PASSWORD })).status).toBe(204);
    expect(await app.sql`SELECT 1 FROM connections`).toHaveLength(0);
    const [event] = await app.sql`SELECT user_id, counterpart_id, event FROM share_events`;
    expect(event).toMatchObject({ user_id: ownerId, counterpart_id: null, event: 'connection_ended' });
  });
});

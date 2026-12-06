import { createHash } from 'node:crypto';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  Client,
  LEGAL,
  PASSWORD,
  freshDb,
  holdRegistrationLock,
  memberClient,
  newInvitation,
  ownerClient,
  startApp,
  startPostgres,
  stopPostgres,
  waitForLockWaiters,
  type PgHarness,
  type TestApp,
} from './auth.helpers.ts';

let pg: PgHarness;
let app: TestApp;
let owner: Client;

beforeAll(async () => {
  pg = await startPostgres();
}, 120_000);
afterAll(() => stopPostgres(pg));

async function boot(overrides: Parameters<typeof startApp>[1] = {}): Promise<void> {
  app = await startApp(await freshDb(pg), overrides);
  owner = await ownerClient(app);
}
afterEach(() => app.close());

describe('crear invitaciones (CA-44)', () => {
  beforeEach(() => boot());

  it('devuelve id, codigo de 128 bits y vencimiento a INVITATION_TTL_DAYS; en la base solo va el SHA-256', async () => {
    const res = await owner.post('/invitations');
    expect(res.status).toBe(201);
    expect(res.body.code).toMatch(/^[A-Za-z0-9_-]{22}$/);
    expect(new Date(res.body.expiresAt).getTime()).toBe(app.clock.now.getTime() + 7 * 86_400_000);
    const [row] = await app.sql`SELECT code_hash FROM invitations WHERE id = ${res.body.id}`;
    expect(Buffer.from(row?.code_hash).toString('hex')).toBe(createHash('sha256').update(res.body.code).digest('hex'));
    expect(JSON.stringify(await app.sql`SELECT * FROM invitations`)).not.toContain(res.body.code);
  });

  it('el codigo solo se muestra al crearla: la lista no lo trae', async () => {
    const { code } = await newInvitation(owner);
    const list = await owner.get('/invitations');
    expect(JSON.stringify(list.body)).not.toContain(code);
    expect(list.body[0]).toMatchObject({ status: 'pending', usedBy: null });
  });

  it('no deja pasar de LIMIT_PENDING_INVITATIONS (5): la sexta es 409 INVITATION_LIMIT_REACHED', async () => {
    for (let i = 0; i < 5; i++) await newInvitation(owner);
    const res = await owner.post('/invitations');
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('INVITATION_LIMIT_REACHED');
  });

  it('una revocada, usada o vencida libera su lugar entre las pendientes', async () => {
    const first = await newInvitation(owner);
    for (let i = 0; i < 4; i++) await newInvitation(owner);
    expect((await owner.post('/invitations')).status).toBe(409);
    await owner.delete(`/invitations/${first.id}`);
    expect((await owner.post('/invitations')).status).toBe(201);
  });

  it('con 5 solicitudes simultaneas con 3 de margen, solo entran las que caben', async () => {
    for (let i = 0; i < 2; i++) await newInvitation(owner);
    const results = await Promise.all(Array.from({ length: 6 }, () => owner.post('/invitations')));
    expect(results.filter((r) => r.status === 201)).toHaveLength(3);
    expect(results.filter((r) => r.status === 409)).toHaveLength(3);
    expect(await app.sql`SELECT 1 FROM invitations`).toHaveLength(5);
  });

  it('con las cuentas activas en el tope, crear invitacion es 409 ACCOUNT_LIMIT_REACHED', async () => {
    await app.sql`UPDATE app_settings SET max_accounts = 1`;
    const res = await owner.post('/invitations');
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('ACCOUNT_LIMIT_REACHED');
  });
});

describe('estado de las invitaciones (CA-44)', () => {
  beforeEach(() => boot());

  it('se calcula: pendiente, usada, caducada o revocada', async () => {
    const used = await newInvitation(owner);
    const revoked = await newInvitation(owner);
    const expired = await newInvitation(owner);
    const pending = await newInvitation(owner);
    await new Client(app).register(used.code, { username: 'ana', displayName: 'Ana' });
    await owner.delete(`/invitations/${revoked.id}`);
    await app.sql`UPDATE invitations SET created_at = now() - interval '10 days', expires_at = now() - interval '1 day' WHERE id = ${expired.id}`;
    const list = (await owner.get('/invitations')).body as { id: string; status: string; usedBy: { displayName: string } | null }[];
    const byId = Object.fromEntries(list.map((i) => [i.id, i]));
    expect(byId[used.id]).toMatchObject({ status: 'used', usedBy: { displayName: 'Ana' } });
    expect(byId[revoked.id]?.status).toBe('revoked');
    expect(byId[expired.id]?.status).toBe('expired');
    expect(byId[pending.id]).toMatchObject({ status: 'pending', usedBy: null });
  });

  it('revocar una usada es 409 INVITATION_USED; una inexistente, 404; revocar dos veces es idempotente', async () => {
    const used = await newInvitation(owner);
    await new Client(app).register(used.code);
    const res = await owner.delete(`/invitations/${used.id}`);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('INVITATION_USED');
    expect((await owner.delete('/invitations/00000000-0000-4000-8000-000000000000')).status).toBe(404);
    const other = await newInvitation(owner);
    expect((await owner.delete(`/invitations/${other.id}`)).status).toBe(204);
    expect((await owner.delete(`/invitations/${other.id}`)).status).toBe(204);
  });

  it('un id que no es uuid es 400 VALIDATION_FAILED', async () => {
    expect((await owner.delete('/invitations/no-es-uuid')).status).toBe(400);
  });
});

describe('POST /auth/register (CA-04, CA-49)', () => {
  beforeEach(() => boot());

  it('crea un miembro con sesion, consume la invitacion y guarda aceptaciones y declaracion de edad', async () => {
    const { code, id } = await newInvitation(owner);
    const ana = new Client(app);
    const res = await ana.register(code);
    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ username: 'ana', role: 'member', mustChangePassword: false });
    expect((await ana.get('/me')).status).toBe(200);
    const [inv] = await app.sql`SELECT used_at, used_by FROM invitations WHERE id = ${id}`;
    expect(inv?.used_at).toBeInstanceOf(Date);
    const [user] = await app.sql`SELECT id, adult_declared_at FROM users WHERE username = 'ana'`;
    expect(inv?.used_by).toBe(user?.id);
    expect(user?.adult_declared_at).toBeInstanceOf(Date);
    expect(await app.sql`SELECT 1 FROM legal_acceptances WHERE user_id = ${user?.id}`).toHaveLength(2);
  });

  it('una invitacion sirve una sola vez: la segunda es 409 INVITATION_USED y no crea la cuenta', async () => {
    const { code } = await newInvitation(owner);
    await new Client(app).register(code, { username: 'ana' });
    const again = await new Client(app).register(code, { username: 'berta' });
    expect(again.status).toBe(409);
    expect(again.body.error.code).toBe('INVITATION_USED');
    expect(await app.sql`SELECT 1 FROM users WHERE username = 'berta'`).toHaveLength(0);
  });

  it('un codigo que no existe es 400 INVITATION_INVALID', async () => {
    const res = await new Client(app).register('codigo-que-no-existe-xx');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVITATION_INVALID');
  });

  it('una revocada es 410 INVITATION_REVOKED', async () => {
    const { code, id } = await newInvitation(owner);
    await owner.delete(`/invitations/${id}`);
    const res = await new Client(app).register(code);
    expect(res.status).toBe(410);
    expect(res.body.error.code).toBe('INVITATION_REVOKED');
  });

  it('una vencida (7 dias) es 410 INVITATION_EXPIRED; justo antes de vencer todavia sirve', async () => {
    const { code } = await newInvitation(owner);
    app.clock.now = new Date(app.clock.now.getTime() + 7 * 86_400_000 - 1000);
    const early = await new Client(app).register(code, { username: 'temprano' });
    expect(early.status).toBe(201);
    const second = await newInvitation(owner);
    app.clock.now = new Date(app.clock.now.getTime() + 7 * 86_400_000 + 1);
    const res = await new Client(app).register(second.code, { username: 'tarde' });
    expect(res.status).toBe(410);
    expect(res.body.error.code).toBe('INVITATION_EXPIRED');
  });

  it('nombre de usuario repetido (sin distinguir mayusculas) es 409 USERNAME_TAKEN y NO consume la invitacion', async () => {
    const { code } = await newInvitation(owner);
    const res = await new Client(app).register(code, { username: 'DUENO' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('USERNAME_TAKEN');
    const [inv] = await app.sql`SELECT used_at FROM invitations`;
    expect(inv?.used_at).toBeNull();
    expect((await new Client(app).register(code, { username: 'libre' })).status).toBe(201);
  });

  it.each(['acceptTerms', 'acceptPrivacy', 'adult'])('sin marcar %s no se crea la cuenta ni se consume la invitacion', async (field) => {
    const { code } = await newInvitation(owner);
    const res = await new Client(app).register(code, { legal: { ...LEGAL, [field]: false } });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('LEGAL_ACCEPTANCE_REQUIRED');
    expect(await app.sql`SELECT 1 FROM users WHERE username = 'ana'`).toHaveLength(0);
    expect((await app.sql`SELECT used_at FROM invitations`)[0]?.used_at).toBeNull();
  });

  it('el espacio alrededor del codigo pegado no lo invalida', async () => {
    const { code } = await newInvitation(owner);
    expect((await new Client(app).register(`  ${code}\n`)).status).toBe(201);
  });

  it('adivinar codigos choca con el limite de /auth/*', async () => {
    await app.close();
    await boot({ rateLimit: { userPerMin: 60, ipPerMin: 300, authIpPerMin: 4 } }); // el setup del dueno ya uso 1
    const c = new Client(app);
    for (let i = 0; i < 3; i++) expect((await c.register(`mal-${i}`)).status).toBe(400);
    expect((await c.register('mal-3')).status).toBe(429);
  });
});

describe('tope de cuentas (CA-43, I-7)', () => {
  beforeEach(() => boot());

  it('con el tope alcanzado, el registro es 409 ACCOUNT_LIMIT_REACHED; si el dueno sube el tope, entra (CA-43)', async () => {
    const { code } = await newInvitation(owner);
    await owner.patch('/admin/settings', { maxAccounts: 1 });
    const blocked = await new Client(app).register(code);
    expect(blocked.status).toBe(409);
    expect(blocked.body.error.code).toBe('ACCOUNT_LIMIT_REACHED');
    expect(await app.sql`SELECT 1 FROM users`).toHaveLength(1);
    expect((await app.sql`SELECT used_at FROM invitations`)[0]?.used_at).toBeNull();
    await owner.patch('/admin/settings', { maxAccounts: 12 });
    expect((await new Client(app).register(code)).status).toBe(201);
  });

  it('las cuentas desactivadas no cuentan para el tope', async () => {
    await app.sql`UPDATE app_settings SET max_accounts = 2`;
    const ana = await memberClient(app, owner);
    expect(ana.cookie).not.toBeNull();
    const anaId = (await app.sql`SELECT id FROM users WHERE username = 'ana'`)[0]?.id as string;
    await owner.post(`/admin/users/${anaId}/deactivate`);
    const { code } = await newInvitation(owner);
    expect((await new Client(app).register(code, { username: 'berta' })).status).toBe(201);
  });

  it('I-7: con el tope a una cuenta de distancia, N registros simultaneos con invitaciones distintas dejan entrar solo a uno', async () => {
    await app.sql`UPDATE app_settings SET max_accounts = 2`; // dueno + 1 cupo
    const invitations = [];
    for (let i = 0; i < 4; i++) invitations.push(await newInvitation(owner));
    // Se retiene el candado de registro hasta que las 4 peticiones esten esperando: llegan juntas al tope.
    const held = await holdRegistrationLock(app.sql);
    const pending = invitations.map((inv, i) => new Client(app).register(inv.code, { username: `persona${i}`, displayName: `P${i}` }));
    const waiting = await waitForLockWaiters(app.sql, 4).finally(() => held.release());
    expect(waiting).toBe(4);
    const results = await Promise.all(pending);
    expect(results.filter((r) => r.status === 201)).toHaveLength(1);
    const rejected = results.filter((r) => r.status !== 201);
    expect(rejected).toHaveLength(3);
    for (const r of rejected) expect(r.body.error.code).toBe('ACCOUNT_LIMIT_REACHED');
    expect(await app.sql`SELECT 1 FROM users WHERE status = 'active'`).toHaveLength(2);
    // las invitaciones rechazadas siguen sin usar
    expect(await app.sql`SELECT 1 FROM invitations WHERE used_at IS NULL`).toHaveLength(3);
  });

  it('dos registros simultaneos con la MISMA invitacion: solo uno la consume', async () => {
    const { code } = await newInvitation(owner);
    const results = await Promise.all([
      new Client(app).register(code, { username: 'uno' }),
      new Client(app).register(code, { username: 'dos' }),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(await app.sql`SELECT 1 FROM users WHERE role = 'member'`).toHaveLength(1);
  });

  it('reactivar y registrar a la vez con un cupo libre: solo uno ocupa el cupo (mismo candado)', async () => {
    await app.sql`UPDATE app_settings SET max_accounts = 3`;
    await memberClient(app, owner, 'ana', 'Ana');
    const anaId = (await app.sql`SELECT id FROM users WHERE username = 'ana'`)[0]?.id as string;
    await owner.post(`/admin/users/${anaId}/deactivate`);
    await memberClient(app, owner, 'berta', 'Berta'); // dueno + berta = 2 activas, 1 cupo
    const { code } = await newInvitation(owner);
    const held = await holdRegistrationLock(app.sql);
    const reactivatePending = owner.post(`/admin/users/${anaId}/reactivate`);
    const registerPending = new Client(app).register(code, { username: 'carla', displayName: 'Carla' });
    const waiting = await waitForLockWaiters(app.sql, 2).finally(() => held.release());
    expect(waiting).toBe(2);
    const [reactivate, register] = await Promise.all([reactivatePending, registerPending]);
    expect([reactivate.status, register.status].filter((s) => s === 409)).toHaveLength(1);
    expect(await app.sql`SELECT 1 FROM users WHERE status = 'active'`).toHaveLength(3);
  });
});

describe('claves en el registro', () => {
  beforeEach(() => boot());

  it('la clave del miembro se guarda con argon2id y la respuesta no la devuelve', async () => {
    const { code } = await newInvitation(owner);
    const res = await new Client(app).register(code);
    expect(JSON.stringify(res.body)).not.toContain(PASSWORD);
    const [u] = await app.sql`SELECT password_hash FROM users WHERE username = 'ana'`;
    expect(u?.password_hash).toMatch(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$/);
  });
});

import { invitationListResponseSchema, validateInvitationResponseSchema } from '@app/shared';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
  Client,
  freshDb,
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

beforeAll(async () => {
  pg = await startPostgres();
}, 120_000);
afterAll(() => stopPostgres(pg));
afterEach(() => app.close());

async function boot(overrides: Parameters<typeof startApp>[1] = {}): Promise<void> {
  app = await startApp(await freshDb(pg), overrides);
  owner = await ownerClient(app);
}

const validate = (client: Client, invitationCode: string) => client.post('/auth/invitations/validate', { invitationCode });

describe('POST /auth/invitations/validate', () => {
  it('con un codigo vigente dice quien invita y hasta cuando vale, sin sesion', async () => {
    await boot();
    const { code } = await newInvitation(owner);
    const res = await validate(new Client(app), code);
    expect(res.status).toBe(200);
    const body = validateInvitationResponseSchema.parse(res.body);
    expect(body.invitedBy.displayName).toBe('Dueño');
    expect(new Date(body.expiresAt).getTime()).toBe(app.clock.now.getTime() + 7 * 86_400_000);
    expect(JSON.stringify(res.body)).not.toContain(code);
    expect(res.headers.get('cache-control')).toBe('no-store');
  });

  it('no consume la invitacion: despues se puede registrar con ella, y tolera espacios alrededor', async () => {
    await boot();
    const { code } = await newInvitation(owner);
    expect((await validate(new Client(app), `  ${code} `)).status).toBe(200);
    expect((await validate(new Client(app), code)).status).toBe(200);
    expect((await new Client(app).register(code)).status).toBe(201);
    const [row] = await app.sql`SELECT used_at FROM invitations`;
    expect(row?.used_at).not.toBeNull();
  });

  it('responde igual que el registro: INVITATION_INVALID, USED, REVOKED y EXPIRED', async () => {
    await boot();
    expect(await validate(new Client(app), 'no-existe-este-codigo')).toMatchObject({ status: 400, body: { error: { code: 'INVITATION_INVALID' } } });

    const used = await newInvitation(owner);
    await new Client(app).register(used.code);
    expect(await validate(new Client(app), used.code)).toMatchObject({ status: 409, body: { error: { code: 'INVITATION_USED' } } });

    const revoked = await newInvitation(owner);
    await owner.delete(`/invitations/${revoked.id}`);
    expect(await validate(new Client(app), revoked.code)).toMatchObject({ status: 410, body: { error: { code: 'INVITATION_REVOKED' } } });

    const expired = await newInvitation(owner);
    app.clock.now = new Date(app.clock.now.getTime() + 8 * 86_400_000);
    expect(await validate(new Client(app), expired.code)).toMatchObject({ status: 410, body: { error: { code: 'INVITATION_EXPIRED' } } });
  });

  it('con el tope de cuentas alcanzado avisa ACCOUNT_LIMIT_REACHED antes de pedir los datos', async () => {
    await boot();
    const { code } = await newInvitation(owner);
    await app.sql`UPDATE app_settings SET max_accounts = 1`;
    expect(await validate(new Client(app), code)).toMatchObject({ status: 409, body: { error: { code: 'ACCOUNT_LIMIT_REACHED' } } });
  });

  it('valida el cuerpo: sin codigo o con uno enorme es VALIDATION_FAILED', async () => {
    await boot();
    expect((await new Client(app).post('/auth/invitations/validate', {})).body.error.code).toBe('VALIDATION_FAILED');
    expect((await validate(new Client(app), 'x'.repeat(201))).status).toBe(400);
  });

  it('comparte el limite por IP de /auth/*: no sirve para probar codigos en cantidad', async () => {
    // El alta del dueno (/auth/setup) ya gasta 1 del cupo de 4.
    await boot({ rateLimit: { userPerMin: 60, ipPerMin: 300, authIpPerMin: 4 } });
    const anon = new Client(app);
    for (let i = 0; i < 3; i++) expect((await validate(anon, `intento-${i}`)).status).toBe(400);
    const blocked = await validate(anon, 'intento-4');
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe('RATE_LIMITED');
    expect(blocked.headers.get('retry-after')).not.toBeNull();
    // El mismo cupo cubre al registro.
    expect((await anon.register('otro-codigo')).status).toBe(429);
  });
});

describe('GET /invitations: codigo recortado', () => {
  it('cumple el contrato, nunca expone el codigo completo y las nuevas traen los ultimos 4 caracteres', async () => {
    await boot();
    // Una invitacion previa a la migracion 0002: sin pista.
    await app.sql`INSERT INTO invitations (created_by, code_hash, expires_at)
      SELECT id, convert_to('previa-sin-pista', 'UTF8'), now() + interval '3 days' FROM users LIMIT 1`;
    const { code } = await newInvitation(owner);
    const res = await owner.get('/invitations');
    const list = invitationListResponseSchema.parse(res.body);
    expect(list).toHaveLength(2);
    expect(JSON.stringify(res.body)).not.toContain(code);
    const hints = list.map((item) => item.codeHint ?? null);
    expect(hints.filter((hint) => hint === null)).toHaveLength(1);
    expect(hints).toContain(code.slice(-4));
    expect(code.slice(-4)).toHaveLength(4);
    expect(await app.sql`SELECT code_hint FROM invitations WHERE code_hash = convert_to('previa-sin-pista', 'UTF8')`).toEqual([{ code_hint: null }]);
  });
});

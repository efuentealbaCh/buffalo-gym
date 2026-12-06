import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { hashPassword } from '../src/auth/passwords.ts';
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

vi.mock('../src/auth/passwords.ts', async (importOriginal) => {
  const original = await importOriginal<typeof import('../src/auth/passwords.ts')>();
  return { ...original, hashPassword: vi.fn(original.hashPassword) };
});

let pg: PgHarness;
let app: TestApp;
beforeAll(async () => {
  pg = await startPostgres();
}, 120_000);
afterAll(() => stopPostgres(pg));
beforeEach(async () => {
  app = await startApp(await freshDb(pg));
});
afterEach(() => app.close());

/** Un rechazo barato no debe costar un argon2 (evita usar el hash como amplificador de CPU). */
describe('no se hashea antes de validar el codigo', () => {
  it('SETUP_CODE incorrecto o setup ya hecho no calculan argon2', async () => {
    vi.mocked(hashPassword).mockClear();
    expect((await new Client(app).setup({ setupCode: 'otro' })).body.error.code).toBe('SETUP_CODE_INVALID');
    expect(hashPassword).not.toHaveBeenCalled();
    await new Client(app).setup();
    expect(hashPassword).toHaveBeenCalledTimes(1);
    vi.mocked(hashPassword).mockClear();
    expect((await new Client(app).setup({ username: 'otro' })).body.error.code).toBe('SETUP_ALREADY_DONE');
    expect(hashPassword).not.toHaveBeenCalled();
  });

  it('invitacion inexistente, usada, revocada o vencida no calculan argon2', async () => {
    const owner = await ownerClient(app);
    const used = await newInvitation(owner);
    const revoked = await newInvitation(owner);
    const expired = await newInvitation(owner);
    await new Client(app).register(used.code);
    await owner.delete(`/invitations/${revoked.id}`);
    await app.sql`UPDATE invitations SET created_at = now() - interval '10 days', expires_at = now() - interval '1 day' WHERE id = ${expired.id}`;
    vi.mocked(hashPassword).mockClear();
    const codes = ['no-existe-xxxxxxxxxxxxxx', used.code, revoked.code, expired.code];
    const results = await Promise.all(codes.map((code, i) => new Client(app).register(code, { username: `user${i}` })));
    expect(results.map((r) => r.body.error.code)).toEqual([
      'INVITATION_INVALID',
      'INVITATION_USED',
      'INVITATION_REVOKED',
      'INVITATION_EXPIRED',
    ]);
    expect(hashPassword).not.toHaveBeenCalled();
  });

  it('con una invitacion valida si hashea (una vez) y crea la cuenta', async () => {
    const owner = await ownerClient(app);
    const { code } = await newInvitation(owner);
    vi.mocked(hashPassword).mockClear();
    expect((await new Client(app).register(code)).status).toBe(201);
    expect(hashPassword).toHaveBeenCalledTimes(1);
  });
});

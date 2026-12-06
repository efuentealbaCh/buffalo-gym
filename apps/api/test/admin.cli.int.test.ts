import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { run, type CliIo } from '../src/admin/cli.ts';
import { resetOwnerPassword } from '../src/admin/reset-password.ts';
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
beforeEach(async () => {
  app = await startApp(await freshDb(pg));
});
afterEach(() => app.close());

const NEW_PASSWORD = 'clave-de-emergencia-9';

describe('resetOwnerPassword (D-6, recuperacion de emergencia)', () => {
  it('cambia la clave del dueno, cierra todas sus sesiones y no pide cambiarla de nuevo', async () => {
    const owner = await ownerClient(app);
    const tablet = new Client(app);
    await tablet.login('dueno');
    expect(await resetOwnerPassword(app.sql, { username: 'dueno', newPassword: NEW_PASSWORD, now: new Date() })).toBe('ok');
    expect((await owner.get('/me')).status).toBe(401);
    expect((await tablet.get('/me')).status).toBe(401);
    expect((await new Client(app).login('dueno', PASSWORD)).status).toBe(401);
    const login = await new Client(app).login('dueno', NEW_PASSWORD);
    expect(login.status).toBe(200);
    expect(login.body.user.mustChangePassword).toBe(false);
    const [u] = await app.sql`SELECT password_hash FROM users WHERE username = 'dueno'`;
    expect(u?.password_hash).toMatch(/^\$argon2id\$/);
    expect(u?.password_hash).not.toContain(NEW_PASSWORD);
  });

  it('levanta el freno de ingreso del dueno para que pueda entrar de inmediato', async () => {
    await ownerClient(app);
    for (let i = 0; i < 10; i++) await new Client(app).login('dueno', 'mala-clave-123');
    expect((await new Client(app).login('dueno', NEW_PASSWORD)).status).toBe(429);
    await resetOwnerPassword(app.sql, { username: 'dueno', newPassword: NEW_PASSWORD, now: new Date() });
    expect((await new Client(app).login('dueno', NEW_PASSWORD)).status).toBe(200);
  });

  it('no existe -> not_found; un miembro -> not_owner, y no cambia nada', async () => {
    const owner = await ownerClient(app);
    await memberClient(app, owner);
    expect(await resetOwnerPassword(app.sql, { username: 'nadie', newPassword: NEW_PASSWORD, now: new Date() })).toBe('not_found');
    expect(await resetOwnerPassword(app.sql, { username: 'ana', newPassword: NEW_PASSWORD, now: new Date() })).toBe('not_owner');
    expect((await new Client(app).login('ana', PASSWORD)).status).toBe(200);
  });
});

describe('pnpm admin -- reset-password <usuario>', () => {
  function io(password: string) {
    const out: string[] = [];
    const err: string[] = [];
    const cliIo: CliIo = { stdout: (t) => void out.push(t), stderr: (t) => void err.push(t), readPassword: async () => password };
    return { cliIo, out, err };
  }

  it('de punta a punta: pide la clave por stdin, la aplica y no la imprime', async () => {
    const owner = await ownerClient(app);
    const { cliIo, out, err } = io(NEW_PASSWORD);
    const code = await run(['--', 'reset-password', 'Dueno'], {
      io: cliIo,
      env: { DATABASE_URL: 'postgres://ignorada' },
      openDb: () => app.sql,
      keepOpen: true,
    });
    expect(code).toBe(0);
    expect(out.join('')).toMatch(/dueno/);
    expect(out.join('') + err.join('')).not.toContain(NEW_PASSWORD);
    expect((await owner.get('/me')).status).toBe(401);
    expect((await new Client(app).login('dueno', NEW_PASSWORD)).status).toBe(200);
  });

  it('un usuario inexistente da exit 1 con mensaje, sin tocar nada', async () => {
    await ownerClient(app);
    const { cliIo, err } = io(NEW_PASSWORD);
    const code = await run(['reset-password', 'nadie'], { io: cliIo, env: { DATABASE_URL: 'x' }, openDb: () => app.sql, keepOpen: true });
    expect(code).toBe(1);
    expect(err.join('')).toMatch(/No existe/);
    expect((await new Client(app).login('dueno', PASSWORD)).status).toBe(200);
  });

  it('un miembro no se restablece por aqui: exit 1', async () => {
    const owner = await ownerClient(app);
    await memberClient(app, owner);
    const { cliIo, err } = io(NEW_PASSWORD);
    const code = await run(['reset-password', 'ana'], { io: cliIo, env: { DATABASE_URL: 'x' }, openDb: () => app.sql, keepOpen: true });
    expect(code).toBe(1);
    expect(err.join('')).toMatch(/dueño/);
  });
});

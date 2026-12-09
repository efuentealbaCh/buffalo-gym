/** Casos borde del MVP (paso 17a): CLI como proceso real, carreras de sync y entradas hostiles. */
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Client, PASSWORD, freshDb, memberClient, ownerClient, startApp, startPostgres, stopPostgres, type PgHarness, type TestApp } from './auth.helpers.ts';
import { customExerciseData, pull, pullAll, pushOk, remove, seedCatalog, upsert, uuid, type PulledChange } from './sync.helpers.ts';

let pg: PgHarness;
let app: TestApp;
let dbUrl: string;
let owner: Client;

beforeAll(async () => {
  pg = await startPostgres();
}, 120_000);
afterAll(() => stopPostgres(pg));
beforeEach(async () => {
  const sql = await freshDb(pg);
  const url = new URL(pg.container.getConnectionUri());
  url.pathname = `/auth_${pg.counter.n}`;
  dbUrl = url.toString();
  app = await startApp(sql);
  await seedCatalog(sql);
  owner = await ownerClient(app);
});
afterEach(() => app.close());

const ROOT = fileURLToPath(new URL('../../..', import.meta.url));

/** `pnpm admin -- ...` tal como lo documenta la guía, con la clave por stdin. */
function admin(args: string[], stdin: string): Promise<{ code: number | null; output: string }> {
  return new Promise((resolve, reject) => {
    // Con shell porque en Windows `pnpm` es un .cmd; los argumentos son constantes de este archivo.
    const child = spawn(['pnpm', 'admin', '--', ...args].join(' '), { cwd: ROOT, env: { ...process.env, DATABASE_URL: dbUrl }, shell: true });
    let output = '';
    child.stdout.on('data', (d) => (output += d));
    child.stderr.on('data', (d) => (output += d));
    child.on('error', reject);
    child.on('close', (code) => resolve({ code, output }));
    child.stdin.end(stdin);
  });
}

describe('CA-83: `pnpm admin -- reset-password` como proceso real', () => {
  it('lee una clave con unicode por stdin, no la imprime, cierra las sesiones y deja entrar', async () => {
    const password = 'ñandú 🦬 clave nueva';
    const { code, output } = await admin(['reset-password', 'dueno'], `${password}\n`);
    expect(output).toContain('Contraseña restablecida');
    expect(code).toBe(0);
    expect(output).not.toContain(password);
    expect((await owner.get('/me')).status).toBe(401);
    expect((await new Client(app).login('dueno', password)).status).toBe(200);
  });

  it('un miembro, una clave corta o stdin vacío salen con error y no cambian nada', async () => {
    await memberClient(app, owner);
    for (const [username, stdin] of [['ana', 'una-clave-valida-99\n'], ['dueno', 'corta\n'], ['dueno', '']] as const) {
      const { code } = await admin(['reset-password', username], stdin);
      expect(code, `${username} ${JSON.stringify(stdin)}`).not.toBe(0);
    }
    expect((await owner.get('/me')).status).toBe(200);
    expect((await new Client(app).login('ana', PASSWORD)).status).toBe(200);
  });
});

describe('dos personas crean el mismo id a la vez, por HTTP (I-3)', () => {
  it('en cada intento una sola se queda con la fila y la otra recibe NOT_FOUND', async () => {
    const other = await memberClient(app, owner);
    for (let i = 0; i < 15; i++) {
      const id = uuid();
      const results = await Promise.all([owner, other].map((c, n) => pushOk(c, [upsert('customExercise', id, customExerciseData(id, { name: `de ${n}` }))])));
      const statuses = results.map((r) => r[0]!.status).sort();
      expect(statuses).toEqual(['applied', 'rejected']);
      expect(results.flat().find((r) => r.status === 'rejected')?.code).toBe('NOT_FOUND');
      const winner = results.findIndex((r) => r[0]!.status === 'applied');
      const rows = await app.sql<{ name: string }[]>`SELECT name FROM custom_exercises WHERE id = ${id}`;
      expect(rows.map((r) => r.name)).toEqual([`de ${winner}`]);
    }
  });
});

describe('pull paginado con pushes entre página y página', () => {
  it('lo editado, borrado o creado a mitad de la descarga llega: el dispositivo converge', async () => {
    const ids = Array.from({ length: 6 }, () => uuid());
    await pushOk(owner, ids.map((id) => upsert('customExercise', id, customExerciseData(id))));
    const local = new Map<string, PulledChange>();
    const first = await pull(owner, 'cursor=0&limit=2');
    for (const c of first.changes) local.set(c.id, c);

    const added = uuid();
    await pushOk(owner, [
      upsert('customExercise', ids[0]!, customExerciseData(ids[0]!, { name: 'editado tras verlo' })),
      remove('customExercise', ids[4]!),
      upsert('customExercise', added, customExerciseData(added)),
    ]);

    let page = first;
    while (page.hasMore) {
      page = await pull(owner, `cursor=${page.cursor}&limit=2`);
      for (const c of page.changes) local.set(c.id, c);
    }
    const server = await pullAll(owner);
    expect([...local.values()].sort((a, b) => a.seq - b.seq)).toEqual(server);
    expect(local.get(ids[0]!)?.data.name).toBe('editado tras verlo');
    expect(local.get(ids[4]!)?.deleted).toBe(true);
    expect(local.has(added)).toBe(true);
  });

  it('reintentar un lote cuya respuesta se perdió (crear y borrar) no mueve nada', async () => {
    const id = uuid();
    const batch = [upsert('customExercise', id, customExerciseData(id)), remove('customExercise', id)];
    await pushOk(owner, batch);
    const before = await pull(owner, 'cursor=0');
    expect((await pushOk(owner, batch)).map((r) => r.status)).toEqual(['duplicate', 'duplicate']);
    expect(await pull(owner, `cursor=${before.cursor}`)).toMatchObject({ changes: [], cursor: before.cursor });
  });
});

describe('entradas hostiles: se rechazan sin 500 y sin arrastrar el resto', () => {
  it.each([
    ['byte nulo', 'a\u0000b'],
    ['surrogate suelto', 'a\ud800b'],
  ])('push con %s en un nombre: el resto del lote se aplica', async (_label, name) => {
    const [bad, good] = [uuid(), uuid()];
    const results = await pushOk(owner, [upsert('customExercise', bad, customExerciseData(bad, { name })), upsert('customExercise', good, customExerciseData(good))]);
    expect(results[1]?.status).toBe('applied');
  });

  it('emoji y tildes vuelven intactos', async () => {
    const id = uuid();
    await pushOk(owner, [upsert('customExercise', id, customExerciseData(id, { name: 'Remo 🦬 búfalo ñ' }))]);
    expect((await pullAll(owner))[0]?.data.name).toBe('Remo 🦬 búfalo ñ');
  });

  it('PATCH /me con byte nulo en el nombre responde 400', async () => {
    const res = await owner.patch('/me', { displayName: 'a\u0000b' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_FAILED');
  });

  it('PATCH /devices/:id con byte nulo en el nombre responde 400', async () => {
    const [device] = (await owner.get('/devices')).body as { id: string }[];
    const res = await owner.patch(`/devices/${device!.id}`, { name: 'a\u0000b' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_FAILED');
  });

  it('registrarse con byte nulo en el nombre visible responde 400', async () => {
    const { code } = (await owner.post('/invitations')).body as { code: string };
    const res = await new Client(app).register(code, { displayName: 'a\u0000b' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_FAILED');
  });

  it('ingresar con byte nulo en el usuario no es un 500', async () => {
    const res = await new Client(app).login('due\u0000no', PASSWORD);
    expect(res.status).toBeLessThan(500);
  });

  it('un lote vacío no rompe', async () => {
    const res = await owner.post('/sync/push', { mutations: [] });
    expect(res.status).toBeLessThan(500);
  });
});

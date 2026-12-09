import { resolve } from 'node:path';
import { CURRENT_LEGAL_VERSIONS } from '@app/shared';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { verifyPassword } from '../src/auth/passwords.ts';
import { importCatalog } from '../src/catalog-import/core/apply.ts';
import { runCheck } from '../src/catalog-import/core/pipeline.ts';
import { ownAdapter } from '../src/catalog-import/sources/own.ts';
import type { Sql } from '../src/db/client.ts';
import { run, type CliDeps } from '../src/seed/cli.ts';
import { DEMO_ACCOUNTS } from '../src/seed/plan.ts';
import { Client, freshDb, ownerClient, startApp, startPostgres, stopPostgres, type PgHarness, type TestApp } from './auth.helpers.ts';
import { pullAll } from './sync.helpers.ts';

const REPO_ROOT = resolve(import.meta.dirname, '../../..');
const SEED_PASSWORD = 'clave-demo-solo-para-pruebas-1';
// Solo pasa la barrera de "host local": la conexion real es siempre la del contenedor (`openDb`), nunca el 5432 del usuario.
const FAKE_LOCAL_URL = 'postgres://buffalo:x@localhost:5432/buffalo';
const NOW = new Date('2026-12-09T15:30:00.000Z'); // miercoles
const DEMO_USERNAMES = DEMO_ACCOUNTS.map((a) => a.username);

const TABLES = [
  'users', 'legal_acceptances', 'custom_exercises', 'exercise_prefs', 'user_settings', 'routines', 'workouts',
  'workout_exercises', 'workout_sets', 'connections', 'share_grants', 'share_hidden_exercises', 'share_events',
] as const;

let pg: PgHarness;
let app: TestApp | undefined;

beforeAll(async () => {
  pg = await startPostgres();
}, 120_000);
afterAll(() => stopPostgres(pg));
afterEach(async () => {
  await app?.close();
  app = undefined;
});

interface Prepared {
  sql: Sql;
  app: TestApp;
}

/** Base nueva con catalogo real y, salvo que se pida lo contrario, el dueno ya creado. */
async function prepare(options: { owner?: boolean; catalog?: boolean } = {}): Promise<Prepared> {
  const sql = await freshDb(pg, 10);
  app = await startApp(sql); // ensureAppSettings + API para iniciar sesion con las cuentas demo
  if (options.owner !== false) await ownerClient(app);
  if (options.catalog !== false) {
    const check = await runCheck({
      adapter: ownAdapter,
      sourcePath: resolve(REPO_ROOT, 'catalog/own/nombres-ejercicios.csv'),
      overridesPath: resolve(REPO_ROOT, 'catalog/own/overrides.csv'),
      replacementsPath: resolve(REPO_ROOT, 'catalog/own/reemplazos.csv'),
    });
    await importCatalog(sql, ownAdapter, check);
  }
  return { sql, app };
}

function harness(sql: Sql, env: NodeJS.ProcessEnv = {}, now: Date = NOW) {
  const out: string[] = [];
  const err: string[] = [];
  const openDb = vi.fn<NonNullable<CliDeps['openDb']>>(() => sql);
  const deps: CliDeps = {
    io: { stdout: (t) => void out.push(t), stderr: (t) => void err.push(t) },
    env: { DATABASE_URL: FAKE_LOCAL_URL, SEED_DEMO_PASSWORD: SEED_PASSWORD, NODE_ENV: 'test', ...env },
    openDb,
    keepOpen: true,
    now: () => now,
  };
  return { deps, out, err, openDb, text: () => out.join('') + err.join('') };
}

async function counts(sql: Sql): Promise<Record<string, number>> {
  const result: Record<string, number> = {};
  for (const table of TABLES) {
    const [row] = await sql<{ n: number }[]>`SELECT count(*)::int AS n FROM ${sql(table)}`;
    result[table] = row?.n ?? 0;
  }
  return result;
}

async function demoUsers(sql: Sql) {
  return sql<{ id: string; username: string; role: string; status: string; password_hash: string }[]>`
    SELECT id, username, role, status, password_hash FROM users WHERE username = ANY(${DEMO_USERNAMES}) ORDER BY username`;
}

// Cada prueba siembra miles de filas y hashea con argon2: con la suite entera en paralelo supera el tope global de 60 s.
describe('seed:demo con Postgres real', { timeout: 240_000 }, () => {
  it('crea las cuentas demo con aceptacion legal vigente, sin tocar al dueno, y los datos piden las reglas de la base', async () => {
    const { sql } = await prepare();
    const [ownerBefore] = await sql`SELECT * FROM users WHERE role = 'owner'`;
    const h = harness(sql);

    expect(await run([], h.deps)).toBe(0);

    // Cuentas: 3 miembros activos, con clave en argon2id que corresponde a SEED_DEMO_PASSWORD.
    const users = await demoUsers(sql);
    expect(users.map((u) => u.username)).toEqual(DEMO_USERNAMES.toSorted());
    for (const u of users) {
      expect(u).toMatchObject({ role: 'member', status: 'active' });
      expect(u.password_hash).toMatch(/^\$argon2id\$/);
      expect(await verifyPassword(u.password_hash, SEED_PASSWORD)).toBe(true);
    }
    expect((await sql`SELECT * FROM users WHERE role = 'owner'`)[0]).toEqual(ownerBefore);
    const acceptances = await sql<{ user_id: string; document: string; version: string }[]>`
      SELECT user_id, document, version FROM legal_acceptances WHERE user_id = ANY(${users.map((u) => u.id)}::uuid[]) ORDER BY user_id, document`;
    expect(acceptances).toHaveLength(users.length * 2);
    expect(acceptances.filter((a) => a.document === 'terms').every((a) => a.version === CURRENT_LEGAL_VERSIONS.terms)).toBe(true);
    expect(acceptances.filter((a) => a.document === 'privacy').every((a) => a.version === CURRENT_LEGAL_VERSIONS.privacy)).toBe(true);

    // Sesiones: 16 semanas por cuenta y 3 o 4 por semana, todas terminadas.
    const weekly = await sql<{ user_id: string; n: number }[]>`
      SELECT user_id, count(*)::int AS n FROM workouts WHERE status = 'finished' AND deleted_at IS NULL
      GROUP BY user_id, date_trunc('week', started_at)`;
    for (const u of users) {
      const rows = weekly.filter((w) => w.user_id === u.id);
      expect(rows).toHaveLength(16);
      for (const r of rows) expect([3, 4]).toContain(r.n);
    }
    const [shape] = await sql<{ warmups: number; working: number; noted: number; undone: number }[]>`
      SELECT count(*) FILTER (WHERE is_warmup)::int AS warmups, count(*) FILTER (WHERE NOT is_warmup)::int AS working,
             (SELECT count(*)::int FROM workouts WHERE notes IS NOT NULL) AS noted,
             count(*) FILTER (WHERE done_at IS NULL)::int AS undone
      FROM workout_sets`;
    expect(shape?.warmups).toBeGreaterThan(0);
    expect(shape?.working).toBeGreaterThan(shape?.warmups ?? 0);
    expect(shape?.noted).toBeGreaterThan(0);
    expect(shape?.undone).toBe(0);

    // Progresion: el peso de trabajo de la banca de Ana al final supera al del principio; hay una descarga entre medio.
    const ana = users.find((u) => u.username === 'demo.ana');
    const bench = await sql<{ top: string; started_at: Date }[]>`
      SELECT max(s.weight_kg)::text AS top, w.started_at
      FROM workout_sets s
      JOIN workout_exercises e ON e.id = s.workout_exercise_id
      JOIN workouts w ON w.id = e.workout_id
      JOIN catalog_exercises c ON c.id = e.exercise_id
      WHERE s.user_id = ${ana?.id as string} AND c.source_key = 'barbell-bench-press' AND NOT s.is_warmup
      GROUP BY w.id, w.started_at ORDER BY w.started_at`;
    const tops = bench.map((b) => Number(b.top));
    expect(tops.length).toBeGreaterThanOrEqual(12);
    expect(tops.at(-1)).toBeGreaterThan(tops[0] as number);
    expect(tops.some((t, i) => i > 0 && t < (tops[i - 1] as number))).toBe(true);

    // Rutinas, favoritos, alias, ejercicio propio y ajustes de Ana.
    const own = async (table: 'routines' | 'custom_exercises') => (await sql`SELECT * FROM ${sql(table)} WHERE user_id = ${ana?.id as string} AND deleted_at IS NULL`).length;
    expect(await own('routines')).toBe(3);
    expect(await own('custom_exercises')).toBe(1);
    const [prefs] = await sql<{ favorites: number; aliased: number; noted: number }[]>`
      SELECT count(*) FILTER (WHERE favorite)::int AS favorites, count(*) FILTER (WHERE cardinality(aliases) > 0)::int AS aliased,
             count(*) FILTER (WHERE note IS NOT NULL)::int AS noted
      FROM exercise_prefs WHERE user_id = ${ana?.id as string}`;
    expect(prefs?.favorites).toBeGreaterThan(0);
    expect(prefs?.aliased).toBeGreaterThan(0);
    expect(prefs?.noted).toBeGreaterThan(0);

    // Conexion aceptada con records y constancia en ambos sentidos, y un ejercicio oculto por Ana.
    const connections = await sql<{ status: string }[]>`SELECT status FROM connections`;
    expect(connections).toEqual([{ status: 'active' }]);
    const grants = await sql<{ category: string }[]>`SELECT category FROM share_grants`;
    expect(grants.map((g) => g.category).toSorted()).toEqual(['consistency', 'consistency', 'records', 'records']);
    const hidden = await sql<{ owner_id: string; source_key: string }[]>`
      SELECT h.owner_id, c.source_key FROM share_hidden_exercises h JOIN catalog_exercises c ON c.id = h.exercise_id`;
    expect(hidden).toEqual([{ owner_id: ana?.id, source_key: 'conventional-deadlift' }]);

    // Nada sale por consola con la clave.
    expect(h.text()).not.toContain(SEED_PASSWORD);
    expect(h.out.join('')).toMatch(/Cuentas creadas: demo\.ana, demo\.bruno, demo\.carla/);
  });

  it('es idempotente: la segunda corrida (incluso otro dia de la semana) deja los mismos conteos, ids y claves', async () => {
    const { sql } = await prepare();
    expect(await run([], harness(sql).deps)).toBe(0);
    const before = await counts(sql);
    const ids = await sql`SELECT id FROM workout_sets ORDER BY id`;
    const hashes = await demoUsers(sql);
    const [connection] = await sql<{ id: string }[]>`SELECT id FROM connections`;
    expect(before.workouts).toBeGreaterThan(100);
    expect(before.workout_sets).toBeGreaterThan(1000);

    const again = harness(sql, {}, new Date(NOW.getTime() + 2 * 86_400_000));
    expect(await run([], again.deps)).toBe(0);

    expect(await counts(sql)).toEqual(before);
    expect(await sql`SELECT id FROM workout_sets ORDER BY id`).toEqual(ids);
    expect(await demoUsers(sql)).toEqual(hashes);
    expect(await sql<{ id: string }[]>`SELECT id FROM connections`).toEqual([connection]);
    expect(again.out.join('')).toMatch(/Cuentas creadas: ninguna/);
    expect(again.out.join('')).toMatch(/0 cambios aplicados/);
  });

  it('las cuentas sirven de verdad: inician sesion con SEED_DEMO_PASSWORD y la API les devuelve sus datos y la conexion', async () => {
    const { sql, app: running } = await prepare();
    expect(await run([], harness(sql).deps)).toBe(0);

    expect((await new Client(running).login('demo.ana', 'otra-clave-que-no-es-123')).status).toBe(401);
    const ana = new Client(running);
    expect((await ana.login('demo.ana', SEED_PASSWORD)).status).toBe(200);
    const pulled = await pullAll(ana);
    const [expected] = await sql<{ n: number }[]>`
      SELECT count(*)::int AS n FROM workouts w JOIN users u ON u.id = w.user_id WHERE u.username = 'demo.ana'`;
    expect(pulled.filter((c) => c.entity === 'workout' && !c.deleted)).toHaveLength(expected?.n as number);
    expect(pulled.filter((c) => c.entity === 'routine')).toHaveLength(3);

    const connections = await ana.get('/connections');
    expect(connections.status).toBe(200);
    expect(connections.body.connections).toHaveLength(1);
    expect(connections.body.connections[0]).toMatchObject({
      status: 'active',
      peer: { displayName: 'Bruno Demo' },
      mine: { records: true, consistency: true },
      theirs: { records: true, consistency: true },
    });
    expect(connections.body.connections[0].mine.hiddenExerciseIds).toHaveLength(1);

    const carla = new Client(running);
    expect((await carla.login('demo.carla', SEED_PASSWORD)).status).toBe(200);
    expect((await carla.get('/connections')).body.connections).toEqual([]);
  });

  it('se niega con NODE_ENV=production: exit 1, no abre la base y no crea nada', async () => {
    const { sql } = await prepare();
    const before = await counts(sql);
    const h = harness(sql, { NODE_ENV: 'production' });
    expect(await run([], h.deps)).toBe(1);
    expect(h.err.join('')).toMatch(/production/);
    expect(h.openDb).not.toHaveBeenCalled();
    expect(await counts(sql)).toEqual(before);
  });

  it('se niega si el host de DATABASE_URL no es local: exit 1, no abre la base y no crea nada', async () => {
    const { sql } = await prepare();
    const before = await counts(sql);
    const h = harness(sql, { DATABASE_URL: 'postgres://u:pw@db.ejemplo.neon.tech/neondb?sslmode=verify-full' });
    expect(await run([], h.deps)).toBe(1);
    expect(h.err.join('')).toMatch(/no es local/);
    expect(h.openDb).not.toHaveBeenCalled();
    expect(await counts(sql)).toEqual(before);
  });

  it('respeta el tope de cuentas: si las 3 no caben no crea ninguna; si caben justo, las crea', async () => {
    const { sql } = await prepare(); // dueno + 3 demo = 4 cuentas activas
    await sql`UPDATE app_settings SET max_accounts = 3`;
    const before = await counts(sql);
    const refused = harness(sql);
    expect(await run([], refused.deps)).toBe(1);
    expect(refused.err.join('')).toMatch(/tope de cuentas/);
    expect(await counts(sql)).toEqual(before);
    expect(await demoUsers(sql)).toEqual([]);

    await sql`UPDATE app_settings SET max_accounts = 4`;
    expect(await run([], harness(sql).deps)).toBe(0);
    expect(await demoUsers(sql)).toHaveLength(3);
    const [limit] = await sql<{ max_accounts: number }[]>`SELECT max_accounts FROM app_settings`;
    expect(limit?.max_accounts).toBe(4); // el tope del dueno no se toca
  });

  it('si demo.ana ya es de una cuenta real, se detiene sin escribir nada ni tocar esa cuenta', async () => {
    const { sql } = await prepare();
    const [real] = await sql<{ id: string }[]>`
      INSERT INTO users (username, display_name, password_hash, role, adult_declared_at)
      VALUES ('demo.ana', 'Ana de verdad', 'hash-real', 'member', now()) RETURNING id`;
    const before = await counts(sql);
    const h = harness(sql);
    expect(await run([], h.deps)).toBe(1);
    expect(h.err.join('')).toMatch(/no es una cuenta demo/);
    expect(await counts(sql)).toEqual(before);
    expect(await sql`SELECT id, display_name, password_hash FROM users WHERE username = 'demo.ana'`).toEqual([
      { id: real?.id, display_name: 'Ana de verdad', password_hash: 'hash-real' },
    ]);
  });

  it('sin dueno no crea cuentas (bloquearia el primer acceso)', async () => {
    const { sql } = await prepare({ owner: false });
    const h = harness(sql);
    expect(await run([], h.deps)).toBe(1);
    expect(h.err.join('')).toMatch(/no tiene dueño/);
    expect((await counts(sql)).users).toBe(0);
  });

  it('sin el catalogo pide cargarlo y no crea nada', async () => {
    const { sql } = await prepare({ catalog: false });
    const before = await counts(sql);
    const h = harness(sql);
    expect(await run([], h.deps)).toBe(1);
    expect(h.err.join('')).toMatch(/pnpm catalog:import/);
    expect(await counts(sql)).toEqual(before);
  });

  it('una cuenta demo desactivada no se reactiva ni se siembra: se detiene con aviso', async () => {
    const { sql } = await prepare();
    expect(await run([], harness(sql).deps)).toBe(0);
    await sql`UPDATE users SET status = 'disabled', disabled_at = now() WHERE username = 'demo.bruno'`;
    const before = await counts(sql);
    const h = harness(sql);
    expect(await run([], h.deps)).toBe(1);
    expect(h.err.join('')).toMatch(/desactivada/);
    expect(await counts(sql)).toEqual(before);
  });
});

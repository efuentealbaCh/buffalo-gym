import { randomBytes } from 'node:crypto';
import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createDb, describeDatabaseTarget, type Sql } from '../src/db/client.ts';
import { loadMigrations, MIGRATION_LOCK_NAME, migrate } from '../src/db/migrate.ts';

const REAL_DIR = fileURLToPath(new URL('../src/db/migrations/', import.meta.url));

let container: StartedPostgreSqlContainer;
let admin: Sql;
const opened: Sql[] = [];
const dirs: string[] = [];
let dbCounter = 0;

beforeAll(async () => {
  container = await new PostgreSqlContainer('postgres:18-alpine').start();
  admin = createDb(container.getConnectionUri(), { max: 1 });
});

afterAll(async () => {
  await Promise.all(opened.map((s) => s.end({ timeout: 5 })));
  await admin?.end({ timeout: 5 });
  await container?.stop();
  for (const dir of dirs) rmSync(dir, { recursive: true, force: true });
});

/** Crea una base vacia dentro del contenedor y devuelve un cliente conectado a ella. */
async function freshDb(max = 2): Promise<Sql> {
  const name = `mig_${++dbCounter}`;
  await admin.unsafe(`CREATE DATABASE ${name}`);
  const url = new URL(container.getConnectionUri());
  url.pathname = `/${name}`;
  const sql = createDb(url.toString(), { max });
  opened.push(sql);
  return sql;
}

/** Carpeta temporal con migraciones de prueba: `{ '0001_a.sql': 'CREATE ...' }`. */
function migrationsDir(files: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), 'bg-migrations-'));
  dirs.push(dir);
  for (const [name, content] of Object.entries(files)) writeFileSync(join(dir, name), content);
  return dir;
}

describe('migrate sobre las migraciones reales', () => {
  it('aplica sobre una base vacia, y una segunda corrida no hace nada', async () => {
    const sql = await freshDb();
    const first = await migrate(sql);
    expect(first).toEqual({ applied: ['0001', '0002'], alreadyApplied: 0 });
    const second = await migrate(sql);
    expect(second).toEqual({ applied: [], alreadyApplied: 2 });

    const rows = await sql<{ n: number }[]>`SELECT count(*)::int AS n FROM schema_migrations`;
    expect(rows[0]?.n).toBe(2);
    const tables = await sql<{ n: number }[]>`
      SELECT count(*)::int AS n FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name <> 'schema_migrations'`;
    expect(tables[0]?.n).toBe(22);
  });

  it('se puede reaplicar desde cero tras recrear el esquema', async () => {
    const sql = await freshDb();
    await migrate(sql);
    await sql.unsafe('DROP SCHEMA public CASCADE; CREATE SCHEMA public').simple();
    expect(await migrate(sql)).toEqual({ applied: ['0001', '0002'], alreadyApplied: 0 });
  });

  it('0002 se aplica sobre una base que solo tiene 0001 y conserva las invitaciones existentes', async () => {
    const sql = await freshDb();
    // Base "de antes": solo 0001, con una invitacion ya creada.
    const only0001 = migrationsDir({});
    copyFileSync(join(REAL_DIR, '0001_init.sql'), join(only0001, '0001_init.sql'));
    expect(await migrate(sql, { dir: only0001 })).toEqual({ applied: ['0001'], alreadyApplied: 0 });
    const hasColumn = await sql<{ n: number }[]>`
      SELECT count(*)::int AS n FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'invitations' AND column_name = 'code_hint'`;
    expect(hasColumn[0]?.n).toBe(0);
    const [owner] = await sql<{ id: string }[]>`
      INSERT INTO users (username, display_name, password_hash, role, adult_declared_at)
      VALUES ('owner', 'Owner', 'x', 'owner', now()) RETURNING id`;
    await sql`
      INSERT INTO invitations (created_by, code_hash, expires_at)
      VALUES (${owner?.id as string}, ${randomBytes(32)}, now() + interval '1 day')`;

    // Se agrega 0002 (el archivo real) y el runner aplica solo esa.
    copyFileSync(join(REAL_DIR, '0002_invitation_code_hint.sql'), join(only0001, '0002_invitation_code_hint.sql'));
    expect(await migrate(sql, { dir: only0001 })).toEqual({ applied: ['0002'], alreadyApplied: 1 });
    expect(await migrate(sql, { dir: only0001 })).toEqual({ applied: [], alreadyApplied: 2 });

    const rows = await sql<{ code_hint: string | null }[]>`SELECT code_hint FROM invitations`;
    expect(rows).toEqual([{ code_hint: null }]);
  });

  it('dos instancias arrancando a la vez se serializan: una aplica y la otra no hace nada', async () => {
    const a = await freshDb();
    const url = new URL(container.getConnectionUri());
    url.pathname = `/mig_${dbCounter}`;
    const b = createDb(url.toString(), { max: 2 });
    opened.push(b);

    const results = await Promise.all([migrate(a), migrate(b)]);
    const applied = results.map((r) => r.applied.length).sort();
    expect(applied).toEqual([0, 2]);
    const rows = await a<{ n: number }[]>`SELECT count(*)::int AS n FROM schema_migrations`;
    expect(rows[0]?.n).toBe(2);
  });
});

describe('candado advisory (AQ-07)', () => {
  it('espera el candado y falla por timeout mientras otro lo tiene; funciona al soltarlo', async () => {
    const sql = await freshDb(3);

    let release!: () => void;
    const held = new Promise<void>((resolve) => (release = resolve));
    let acquired!: () => void;
    const hasLock = new Promise<void>((resolve) => (acquired = resolve));
    const holder = sql.begin(async (tx) => {
      await tx`SELECT pg_advisory_xact_lock(hashtextextended(${MIGRATION_LOCK_NAME}, 0))`;
      acquired();
      await held;
    });
    await hasLock;

    await expect(migrate(sql, { lockTimeoutMs: 300 })).rejects.toMatchObject({ code: '55P03' });
    const pending = await sql<{ exists: boolean }[]>`SELECT to_regclass('users') IS NOT NULL AS exists`;
    expect(pending[0]?.exists).toBe(false);

    release();
    await holder;
    expect(await migrate(sql)).toEqual({ applied: ['0001', '0002'], alreadyApplied: 0 });
  });
});

describe('integridad del runner', () => {
  it('es todo o nada: si una migracion falla, no queda nada aplicado', async () => {
    const sql = await freshDb();
    const dir = migrationsDir({
      '0001_a.sql': 'CREATE TABLE a (id int PRIMARY KEY);',
      '0002_b.sql': 'CREATE TABLE b (id int PRIMARY KEY); SELECT 1/0;',
    });
    await expect(migrate(sql, { dir })).rejects.toMatchObject({ code: '22012' });
    const rows = await sql<{ a: string | null; b: string | null; m: string | null }[]>`
      SELECT to_regclass('a')::text AS a, to_regclass('b')::text AS b, to_regclass('schema_migrations')::text AS m`;
    expect(rows[0]).toEqual({ a: null, b: null, m: null });
  });

  it('aplica solo las nuevas cuando se agregan migraciones', async () => {
    const sql = await freshDb();
    const dir = migrationsDir({ '0001_a.sql': 'CREATE TABLE a (id int PRIMARY KEY);' });
    expect(await migrate(sql, { dir })).toEqual({ applied: ['0001'], alreadyApplied: 0 });
    writeFileSync(join(dir, '0002_b.sql'), 'CREATE TABLE b (id int PRIMARY KEY);');
    expect(await migrate(sql, { dir })).toEqual({ applied: ['0002'], alreadyApplied: 1 });
  });

  it('se niega a seguir si una migracion ya aplicada cambio', async () => {
    const sql = await freshDb();
    const dir = migrationsDir({ '0001_a.sql': 'CREATE TABLE a (id int PRIMARY KEY);' });
    await migrate(sql, { dir });
    writeFileSync(join(dir, '0001_a.sql'), 'CREATE TABLE a (id int PRIMARY KEY, extra int);');
    await expect(migrate(sql, { dir })).rejects.toThrow(/0001_a cambio despues de aplicarse/);
  });

  it('se niega a seguir si la base tiene una migracion que el codigo no conoce', async () => {
    const sql = await freshDb();
    const dir = migrationsDir({
      '0001_a.sql': 'CREATE TABLE a (id int PRIMARY KEY);',
      '0002_b.sql': 'CREATE TABLE b (id int PRIMARY KEY);',
    });
    await migrate(sql, { dir });
    const older = migrationsDir({ '0001_a.sql': 'CREATE TABLE a (id int PRIMARY KEY);' });
    await expect(migrate(sql, { dir: older })).rejects.toThrow(/0002.*no existe en el codigo/);
  });
});

describe('lockTimeoutMs', () => {
  it.each([Number.NaN, -1, 0, 1.5, Number.POSITIVE_INFINITY])('rechaza %s', async (value) => {
    const sql = await freshDb();
    await expect(migrate(sql, { lockTimeoutMs: value })).rejects.toThrow(/lockTimeoutMs debe ser un entero positivo/);
    // No toco la base: ni siquiera creo schema_migrations.
    const rows = await sql<{ m: string | null }[]>`SELECT to_regclass('schema_migrations')::text AS m`;
    expect(rows[0]?.m).toBeNull();
  });
});

describe('loadMigrations', () => {
  it('el checksum no depende del fin de linea (LF o CRLF)', () => {
    const body = ['CREATE TABLE a (', '  id int PRIMARY KEY', ');', ''];
    const lf = loadMigrations(migrationsDir({ '0001_a.sql': body.join('\n') }))[0];
    const crlf = loadMigrations(migrationsDir({ '0001_a.sql': body.join('\r\n') }))[0];
    expect(crlf?.checksum).toBe(lf?.checksum);
    expect(crlf?.sql).toBe(lf?.sql);
    expect(crlf?.sql).not.toContain('\r');
    const changed = loadMigrations(migrationsDir({ '0001_a.sql': body.join('\n').replace('int', 'bigint') }))[0];
    expect(changed?.checksum).not.toBe(lf?.checksum);
  });

  it('lee la carpeta real con checksum SHA-256', () => {
    const migrations = loadMigrations();
    expect(migrations.map((m) => `${m.version}_${m.name}`)).toEqual(['0001_init', '0002_invitation_code_hint']);
    expect(migrations[0]?.checksum).toMatch(/^[0-9a-f]{64}$/);
  });

  it('rechaza nombres invalidos y huecos en la numeracion', () => {
    expect(() => loadMigrations(migrationsDir({ 'init.sql': 'SELECT 1' }))).toThrow(/Nombre de migracion invalido/);
    expect(() => loadMigrations(migrationsDir({ '0002_b.sql': 'SELECT 1' }))).toThrow(/consecutivas/);
    expect(() => loadMigrations(migrationsDir({ '0001_a.sql': 'SELECT 1', '0003_c.sql': 'SELECT 1' }))).toThrow(/consecutivas/);
  });
});

describe('describeDatabaseTarget', () => {
  it('no muestra usuario ni clave y enmascara hosts remotos', () => {
    expect(describeDatabaseTarget('postgres://buffalo:secreto@localhost:5433/buffalo')).toBe('localhost:5433/buffalo');
    const remote = describeDatabaseTarget('postgres://u:secreto@ep-cool-name-123.us-east-2.aws.neon.tech/neondb?sslmode=require');
    expect(remote).toBe('ep-***tech:5432/neondb');
    expect(remote).not.toContain('secreto');
  });
});

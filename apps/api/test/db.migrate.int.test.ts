import { randomBytes, randomUUID } from 'node:crypto';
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

// --- 0003: contador por usuario (ADR 0013) ---------------------------------------------------

type Legacy = { sql: Sql; dir: string; a: string; b: string; c: string };
interface SyncRow { user: string; table: string; key: string; seq: bigint; updatedAt: string }

/** Carpeta con 0001 y 0002 reales: la base "de antes" de 0003. */
function dirUpTo0002(): string {
  const dir = migrationsDir({});
  copyFileSync(join(REAL_DIR, '0001_init.sql'), join(dir, '0001_init.sql'));
  copyFileSync(join(REAL_DIR, '0002_invitation_code_hint.sql'), join(dir, '0002_invitation_code_hint.sql'));
  return dir;
}

async function insertUser(sql: Sql, name: string): Promise<string> {
  const [row] = await sql<{ id: string }[]>`
    INSERT INTO users (username, display_name, password_hash, role, adult_declared_at)
    VALUES (${name}, ${name}, 'x', 'member', now()) RETURNING id`;
  return (row as { id: string }).id;
}

/**
 * Base con 0001 y 0002 y datos de tres personas con la secuencia global: A y B escriben intercalados (con
 * huecos de secuencia, una actualizacion y una lapida en cascada) y C no escribe nada.
 */
async function legacyDb(): Promise<Legacy> {
  const sql = await freshDb();
  const dir = dirUpTo0002();
  await migrate(sql, { dir });
  const [a, b, c] = [await insertUser(sql, 'ana'), await insertUser(sql, 'beto'), await insertUser(sql, 'cami')];
  const burn = async (n: number): Promise<void> => {
    for (let i = 0; i < n; i += 1) await sql`SELECT nextval('change_seq')`;
  };
  const routine = async (user: string, name: string): Promise<string> => {
    const id = randomUUID();
    await sql`INSERT INTO routines (id, user_id, name, client_updated_at) VALUES (${id}, ${user}, ${name}, now())`;
    return id;
  };
  const workout = async (user: string): Promise<string> => {
    const id = randomUUID();
    await sql`INSERT INTO workouts (id, user_id, started_at, status, client_updated_at) VALUES (${id}, ${user}, now(), 'active', now())`;
    return id;
  };

  const ra = await routine(a, 'A1');
  await routine(b, 'B1');
  const wa = await workout(a);
  await sql`INSERT INTO user_settings (user_id, client_updated_at) VALUES (${b}, now())`;
  await burn(7);
  const weId = randomUUID();
  await sql`
    INSERT INTO workout_exercises (id, user_id, workout_id, position, exercise_id, exercise_source, exercise_name, tracking_type, client_updated_at)
    VALUES (${weId}, ${a}, ${wa}, 0, ${randomUUID()}, 'catalog', 'Press banca', 'weight_reps', now())`;
  const wb = await workout(b);
  await sql`
    INSERT INTO workout_sets (id, user_id, workout_exercise_id, position, weight_value, weight_unit, reps, client_updated_at)
    VALUES (${randomUUID()}, ${a}, ${weId}, 0, '100', 'kg', 5, now())`;
  await sql`
    INSERT INTO custom_exercises (id, user_id, name, body_part, primary_muscle, equipment, tracking_type, client_updated_at)
    VALUES (${randomUUID()}, ${b}, 'Mi ejercicio', 'arms', 'biceps', ${['dumbbell']}, 'weight_reps', now())`;
  await burn(3);
  await sql`UPDATE routines SET name = 'A1 v2' WHERE id = ${ra}`; // actualizacion: el seq de ra salta al final
  await sql`UPDATE workouts SET deleted_at = now() WHERE id = ${wb}`; // lapida
  await sql`INSERT INTO exercise_prefs (user_id, exercise_id, exercise_source, client_updated_at) VALUES (${a}, ${randomUUID()}, 'catalog', now())`;
  await routine(b, 'B2');
  return { sql, dir, a, b, c };
}

async function syncRows(sql: Sql): Promise<SyncRow[]> {
  const rows = await sql<{ user_id: string; tbl: string; key: string; seq: string; updated_at: string }[]>`
    SELECT user_id::text, tbl, key, seq::text, updated_at::text FROM (
      SELECT user_id, 'custom_exercises' AS tbl, id::text AS key, seq, updated_at FROM custom_exercises
      UNION ALL SELECT user_id, 'exercise_prefs', exercise_id::text, seq, updated_at FROM exercise_prefs
      UNION ALL SELECT user_id, 'user_settings', user_id::text, seq, updated_at FROM user_settings
      UNION ALL SELECT user_id, 'routines', id::text, seq, updated_at FROM routines
      UNION ALL SELECT user_id, 'workouts', id::text, seq, updated_at FROM workouts
      UNION ALL SELECT user_id, 'workout_exercises', id::text, seq, updated_at FROM workout_exercises
      UNION ALL SELECT user_id, 'workout_sets', id::text, seq, updated_at FROM workout_sets
    ) r ORDER BY r.user_id, r.seq`;
  return rows.map((r) => ({ user: r.user_id, table: r.tbl, key: r.key, seq: BigInt(r.seq), updatedAt: r.updated_at }));
}

describe('0003: contador de cambios por usuario (ADR 0013)', () => {
  it('renumera cada usuario a M+1..N en el orden anterior, sin tocar updated_at ni el seq maximo previo', async () => {
    const { sql, dir, a, b, c } = await legacyDb();
    const before = await syncRows(sql);
    expect(new Set(before.map((r) => r.user))).toEqual(new Set([a, b])); // C no tiene filas
    // Antes: huecos que delatan a los demas (el seq de A salta por lo que escribe B).
    const aBefore = before.filter((r) => r.user === a).map((r) => r.seq);
    expect(aBefore.slice(1).some((s, i) => s - (aBefore[i] as bigint) > 1n)).toBe(true);

    copyFileSync(join(REAL_DIR, '0003_user_sync_seq.sql'), join(dir, '0003_user_sync_seq.sql'));
    expect(await migrate(sql, { dir })).toEqual({ applied: ['0003'], alreadyApplied: 2 });

    const after = await syncRows(sql);
    expect(after).toHaveLength(before.length);
    const states = await sql<{ user_id: string; last_seq: string }[]>`SELECT user_id::text, last_seq::text FROM user_sync_state`;
    const stateOf = new Map(states.map((s) => [s.user_id, BigInt(s.last_seq)]));
    // Un usuario sin filas no recibe fila de contador.
    expect([...stateOf.keys()].sort()).toEqual([a, b].sort());
    expect(stateOf.has(c)).toBe(false);

    for (const user of [a, b]) {
      const prev = before.filter((r) => r.user === user); // ya ordenadas por el seq global anterior
      const next = after.filter((r) => r.user === user);
      const m = (prev[prev.length - 1] as SyncRow).seq; // M: el mayor seq previo del usuario
      const n = BigInt(prev.length);
      // Mismas filas, mismo orden relativo, seq = M + 1..N consecutivos (sin huecos).
      expect(next.map((r) => `${r.table}:${r.key}`)).toEqual(prev.map((r) => `${r.table}:${r.key}`));
      expect(next.map((r) => r.seq)).toEqual(prev.map((_, i) => m + BigInt(i) + 1n));
      expect(stateOf.get(user)).toBe(m + n);
      // El contador nunca queda por debajo del mayor seq que el usuario ya habia visto.
      expect(stateOf.get(user) as bigint).toBeGreaterThanOrEqual(m);
      // El trigger estaba desactivado: updated_at intacto.
      expect(next.map((r) => r.updatedAt)).toEqual(prev.map((r) => r.updatedAt));
    }
  });

  it('un cursor anterior C <= M recibe todas las filas renumeradas (ninguna queda por debajo)', async () => {
    const { sql, dir, a, b } = await legacyDb();
    const before = await syncRows(sql);
    copyFileSync(join(REAL_DIR, '0003_user_sync_seq.sql'), join(dir, '0003_user_sync_seq.sql'));
    await migrate(sql, { dir });
    const after = await syncRows(sql);
    for (const user of [a, b]) {
      const prev = before.filter((r) => r.user === user);
      const m = (prev[prev.length - 1] as SyncRow).seq;
      const next = after.filter((r) => r.user === user);
      // Todo cursor legitimo (un seq global ya visto) es <= M: todas las filas quedan estrictamente por encima.
      for (const cursor of [0n, prev[0]?.seq as bigint, m]) {
        expect(next.filter((r) => r.seq > cursor)).toHaveLength(next.length);
      }
    }
  });

  it('las escrituras posteriores continuan desde M+N y aislan a cada usuario', async () => {
    const { sql, dir, a, b, c } = await legacyDb();
    copyFileSync(join(REAL_DIR, '0003_user_sync_seq.sql'), join(dir, '0003_user_sync_seq.sql'));
    await migrate(sql, { dir });
    const last = async (user: string): Promise<bigint | null> => {
      const rows = await sql<{ last_seq: string }[]>`SELECT last_seq::text FROM user_sync_state WHERE user_id = ${user}`;
      return rows[0] ? BigInt(rows[0].last_seq) : null;
    };
    const [la, lb] = [await last(a) as bigint, await last(b) as bigint];
    const insert = async (user: string): Promise<bigint> => {
      const [row] = await sql<{ seq: string }[]>`
        INSERT INTO routines (id, user_id, name, client_updated_at) VALUES (${randomUUID()}, ${user}, 'N', now()) RETURNING seq::text`;
      return BigInt((row as { seq: string }).seq);
    };
    expect(await insert(a)).toBe(la + 1n);
    for (let i = 0; i < 4; i += 1) await insert(b);
    expect(await insert(a)).toBe(la + 2n); // lo que escribio B no se nota en A
    expect(await last(b)).toBe(lb + 4n);
    expect(await insert(c)).toBe(1n); // C parte de cero
  });

  it('es idempotente segun el runner: una segunda corrida no cambia nada', async () => {
    const { sql, dir } = await legacyDb();
    copyFileSync(join(REAL_DIR, '0003_user_sync_seq.sql'), join(dir, '0003_user_sync_seq.sql'));
    await migrate(sql, { dir });
    const snapshot = {
      rows: await syncRows(sql),
      states: await sql`SELECT user_id::text, last_seq::text FROM user_sync_state ORDER BY user_id`,
    };
    expect(await migrate(sql, { dir })).toEqual({ applied: [], alreadyApplied: 3 });
    expect(await syncRows(sql)).toEqual(snapshot.rows);
    expect(await sql`SELECT user_id::text, last_seq::text FROM user_sync_state ORDER BY user_id`).toEqual(snapshot.states);
  });

  it('dos bases iguales dan la misma numeracion (determinista)', async () => {
    const shape = async (): Promise<string[]> => {
      const { sql, dir } = await legacyDb();
      copyFileSync(join(REAL_DIR, '0003_user_sync_seq.sql'), join(dir, '0003_user_sync_seq.sql'));
      await migrate(sql, { dir });
      // Los ids se generan al azar: se compara el patron (usuario por orden de nombre, tabla, seq).
      const rows = await sql<{ username: string; tbl: string; seq: string }[]>`
        SELECT u.username, r.tbl, r.seq::text FROM (
          SELECT user_id, 'custom_exercises' AS tbl, seq FROM custom_exercises
          UNION ALL SELECT user_id, 'exercise_prefs', seq FROM exercise_prefs
          UNION ALL SELECT user_id, 'user_settings', seq FROM user_settings
          UNION ALL SELECT user_id, 'routines', seq FROM routines
          UNION ALL SELECT user_id, 'workouts', seq FROM workouts
          UNION ALL SELECT user_id, 'workout_exercises', seq FROM workout_exercises
          UNION ALL SELECT user_id, 'workout_sets', seq FROM workout_sets
        ) r JOIN users u ON u.id = r.user_id ORDER BY u.username, r.seq`;
      const states = await sql<{ username: string; last_seq: string }[]>`
        SELECT u.username, s.last_seq::text FROM user_sync_state s JOIN users u ON u.id = s.user_id ORDER BY u.username`;
      return [...rows.map((r) => `${r.username}/${r.tbl}/${r.seq}`), ...states.map((s) => `${s.username}=${s.last_seq}`)];
    };
    const first = await shape();
    expect(first.length).toBeGreaterThan(10);
    expect(await shape()).toEqual(first);
  });

  it('sobre una base sin datos aplica y deja el contador vacio', async () => {
    const sql = await freshDb();
    const dir = dirUpTo0002();
    await migrate(sql, { dir });
    copyFileSync(join(REAL_DIR, '0003_user_sync_seq.sql'), join(dir, '0003_user_sync_seq.sql'));
    expect(await migrate(sql, { dir })).toEqual({ applied: ['0003'], alreadyApplied: 2 });
    expect(await sql`SELECT 1 FROM user_sync_state`).toHaveLength(0);
  });

  it('aborta todo si hay un seq repetido entre filas, y la base queda como estaba', async () => {
    const { sql, dir, a, b } = await legacyDb();
    // Un seq repetido entre dos usuarios no puede darse con una sola secuencia: se fuerza sin trigger.
    await sql`ALTER TABLE routines DISABLE TRIGGER routines_touch`;
    await sql`UPDATE routines SET seq = (SELECT seq FROM workouts WHERE user_id = ${b} LIMIT 1) WHERE user_id = ${a}`;
    await sql`ALTER TABLE routines ENABLE TRIGGER routines_touch`;
    const before = await syncRows(sql);
    copyFileSync(join(REAL_DIR, '0003_user_sync_seq.sql'), join(dir, '0003_user_sync_seq.sql'));
    await expect(migrate(sql, { dir })).rejects.toThrow(/seq repetido/);
    const state = await sql<{ t: string | null; n: number }[]>`
      SELECT to_regclass('user_sync_state')::text AS t, (SELECT count(*)::int FROM schema_migrations) AS n`;
    expect(state[0]).toEqual({ t: null, n: 2 });
    expect(await syncRows(sql)).toEqual(before);
    // Los triggers siguen activos tras el rollback (el DISABLE/ENABLE de 0003 tambien se revirtio).
    const disabled = await sql<{ n: number }[]>`SELECT count(*)::int AS n FROM pg_trigger WHERE tgname LIKE '%\\_touch' AND tgenabled = 'D'`;
    expect(disabled[0]?.n).toBe(0);
  });

  it('no edita 0001 ni 0002: sus checksums no cambian al agregar 0003', async () => {
    const sql = await freshDb();
    const dir = dirUpTo0002();
    await migrate(sql, { dir });
    const before = await sql<{ version: string; checksum: string }[]>`SELECT version, checksum FROM schema_migrations ORDER BY version`;
    copyFileSync(join(REAL_DIR, '0003_user_sync_seq.sql'), join(dir, '0003_user_sync_seq.sql'));
    await migrate(sql, { dir });
    const after = await sql<{ version: string; checksum: string }[]>`
      SELECT version, checksum FROM schema_migrations WHERE version IN ('0001', '0002') ORDER BY version`;
    expect(after).toEqual(before);
    const real = loadMigrations();
    expect(after.map((r) => r.checksum)).toEqual(real.slice(0, 2).map((m) => m.checksum));
  });
});

describe('migrate sobre las migraciones reales', () => {
  it('aplica sobre una base vacia, y una segunda corrida no hace nada', async () => {
    const sql = await freshDb();
    const first = await migrate(sql);
    expect(first).toEqual({ applied: ['0001', '0002', '0003'], alreadyApplied: 0 });
    const second = await migrate(sql);
    expect(second).toEqual({ applied: [], alreadyApplied: 3 });

    const rows = await sql<{ n: number }[]>`SELECT count(*)::int AS n FROM schema_migrations`;
    expect(rows[0]?.n).toBe(3);
    const tables = await sql<{ n: number }[]>`
      SELECT count(*)::int AS n FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name <> 'schema_migrations'`;
    expect(tables[0]?.n).toBe(23);
  });

  it('se puede reaplicar desde cero tras recrear el esquema', async () => {
    const sql = await freshDb();
    await migrate(sql);
    await sql.unsafe('DROP SCHEMA public CASCADE; CREATE SCHEMA public').simple();
    expect(await migrate(sql)).toEqual({ applied: ['0001', '0002', '0003'], alreadyApplied: 0 });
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
    expect(applied).toEqual([0, 3]);
    const rows = await a<{ n: number }[]>`SELECT count(*)::int AS n FROM schema_migrations`;
    expect(rows[0]?.n).toBe(3);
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
    expect(await migrate(sql)).toEqual({ applied: ['0001', '0002', '0003'], alreadyApplied: 0 });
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
    expect(migrations.map((m) => `${m.version}_${m.name}`)).toEqual(['0001_init', '0002_invitation_code_hint', '0003_user_sync_seq']);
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

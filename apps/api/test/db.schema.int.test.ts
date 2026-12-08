import { randomBytes, randomUUID } from 'node:crypto';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import type postgres from 'postgres';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createDb, type Sql } from '../src/db/client.ts';
import { migrate } from '../src/db/migrate.ts';

type Tx = postgres.TransactionSql;

const EXPECTED_TABLES = [
  'app_settings', 'applied_mutations', 'auth_sessions', 'catalog_exercises', 'catalog_sources',
  'catalog_versions', 'connections', 'custom_exercises', 'devices', 'exercise_prefs', 'invitations',
  'legal_acceptances', 'login_attempts', 'routines', 'share_events', 'share_grants',
  'share_hidden_exercises', 'user_settings', 'user_sync_state', 'users', 'workout_exercises', 'workout_sets', 'workouts',
];
const SYNC_TABLES = [
  'custom_exercises', 'exercise_prefs', 'user_settings', 'routines', 'workouts', 'workout_exercises', 'workout_sets',
];

const EXPECTED_INDEXES = [
  'CREATE UNIQUE INDEX app_settings_pkey ON public.app_settings USING btree (id)',
  'CREATE INDEX applied_mutations_age ON public.applied_mutations USING btree (applied_at)',
  'CREATE UNIQUE INDEX applied_mutations_pkey ON public.applied_mutations USING btree (user_id, mutation_id)',
  'CREATE UNIQUE INDEX auth_sessions_device_id_key ON public.auth_sessions USING btree (device_id)',
  'CREATE UNIQUE INDEX auth_sessions_pkey ON public.auth_sessions USING btree (id)',
  'CREATE UNIQUE INDEX auth_sessions_token_hash_key ON public.auth_sessions USING btree (token_hash)',
  'CREATE INDEX auth_sessions_user ON public.auth_sessions USING btree (user_id)',
  'CREATE UNIQUE INDEX catalog_exercises_pkey ON public.catalog_exercises USING btree (id)',
  'CREATE UNIQUE INDEX catalog_exercises_source_id_source_key_key ON public.catalog_exercises USING btree (source_id, source_key)',
  'CREATE UNIQUE INDEX catalog_sources_pkey ON public.catalog_sources USING btree (id)',
  'CREATE UNIQUE INDEX catalog_versions_pkey ON public.catalog_versions USING btree (id)',
  'CREATE UNIQUE INDEX connections_id_user_a_user_b_status_key ON public.connections USING btree (id, user_a, user_b, status)',
  'CREATE UNIQUE INDEX connections_pkey ON public.connections USING btree (id)',
  'CREATE UNIQUE INDEX connections_user_a_user_b_key ON public.connections USING btree (user_a, user_b)',
  'CREATE INDEX connections_user_b ON public.connections USING btree (user_b)',
  'CREATE UNIQUE INDEX custom_exercises_id_user_id_key ON public.custom_exercises USING btree (id, user_id)',
  'CREATE UNIQUE INDEX custom_exercises_pkey ON public.custom_exercises USING btree (id)',
  'CREATE INDEX custom_exercises_user_seq ON public.custom_exercises USING btree (user_id, seq)',
  'CREATE UNIQUE INDEX devices_id_user_id_key ON public.devices USING btree (id, user_id)',
  'CREATE UNIQUE INDEX devices_pkey ON public.devices USING btree (id)',
  'CREATE INDEX devices_user ON public.devices USING btree (user_id)',
  'CREATE UNIQUE INDEX exercise_prefs_pkey ON public.exercise_prefs USING btree (user_id, exercise_id)',
  'CREATE INDEX exercise_prefs_user_seq ON public.exercise_prefs USING btree (user_id, seq)',
  'CREATE UNIQUE INDEX invitations_code_hash_key ON public.invitations USING btree (code_hash)',
  'CREATE INDEX invitations_pending ON public.invitations USING btree (created_by) WHERE ((used_at IS NULL) AND (revoked_at IS NULL))',
  'CREATE UNIQUE INDEX invitations_pkey ON public.invitations USING btree (id)',
  'CREATE UNIQUE INDEX legal_acceptances_pkey ON public.legal_acceptances USING btree (user_id, document, version)',
  'CREATE INDEX login_attempts_ip ON public.login_attempts USING btree (ip, attempted_at)',
  'CREATE UNIQUE INDEX login_attempts_pkey ON public.login_attempts USING btree (id)',
  'CREATE INDEX login_attempts_user ON public.login_attempts USING btree (username_key, attempted_at)',
  'CREATE UNIQUE INDEX routines_id_user_id_key ON public.routines USING btree (id, user_id)',
  'CREATE UNIQUE INDEX routines_pkey ON public.routines USING btree (id)',
  'CREATE INDEX routines_user_seq ON public.routines USING btree (user_id, seq)',
  'CREATE UNIQUE INDEX share_events_pkey ON public.share_events USING btree (id)',
  'CREATE INDEX share_events_user ON public.share_events USING btree (user_id, created_at)',
  'CREATE UNIQUE INDEX share_grants_pkey ON public.share_grants USING btree (connection_id, owner_id, category)',
  'CREATE UNIQUE INDEX share_hidden_exercises_pkey ON public.share_hidden_exercises USING btree (connection_id, owner_id, exercise_id)',
  'CREATE UNIQUE INDEX user_settings_pkey ON public.user_settings USING btree (user_id)',
  'CREATE INDEX user_settings_user_seq ON public.user_settings USING btree (user_id, seq)',
  'CREATE UNIQUE INDEX user_sync_state_pkey ON public.user_sync_state USING btree (user_id)',
  'CREATE UNIQUE INDEX users_one_owner ON public.users USING btree ((true)) WHERE (role = \'owner\'::text)',
  'CREATE UNIQUE INDEX users_pkey ON public.users USING btree (id)',
  'CREATE UNIQUE INDEX users_username_key ON public.users USING btree (username)',
  'CREATE UNIQUE INDEX workout_exercises_id_user_id_key ON public.workout_exercises USING btree (id, user_id)',
  'CREATE INDEX workout_exercises_parent ON public.workout_exercises USING btree (workout_id, user_id)',
  'CREATE UNIQUE INDEX workout_exercises_pkey ON public.workout_exercises USING btree (id)',
  'CREATE INDEX workout_exercises_user_exercise ON public.workout_exercises USING btree (user_id, exercise_id) WHERE (deleted_at IS NULL)',
  'CREATE INDEX workout_exercises_user_seq ON public.workout_exercises USING btree (user_id, seq)',
  'CREATE UNIQUE INDEX workout_sets_id_user_id_key ON public.workout_sets USING btree (id, user_id)',
  'CREATE INDEX workout_sets_parent ON public.workout_sets USING btree (workout_exercise_id, user_id)',
  'CREATE UNIQUE INDEX workout_sets_pkey ON public.workout_sets USING btree (id)',
  'CREATE INDEX workout_sets_user_seq ON public.workout_sets USING btree (user_id, seq)',
  'CREATE UNIQUE INDEX workouts_id_user_id_key ON public.workouts USING btree (id, user_id)',
  'CREATE UNIQUE INDEX workouts_pkey ON public.workouts USING btree (id)',
  'CREATE INDEX workouts_user_seq ON public.workouts USING btree (user_id, seq)',
  'CREATE INDEX workouts_user_started ON public.workouts USING btree (user_id, started_at) WHERE (deleted_at IS NULL)',
];

const CHECK = '23514';
const UNIQUE = '23505';
const FOREIGN_KEY = '23503';
const GENERATED_COLUMN = '428C9';

let container: StartedPostgreSqlContainer;
let sql: Sql;

beforeAll(async () => {
  container = await new PostgreSqlContainer('postgres:18-alpine').start();
  sql = createDb(container.getConnectionUri(), { max: 3 });
  await migrate(sql);
});

afterAll(async () => {
  await sql?.end({ timeout: 5 });
  await container?.stop();
});

// --- utilidades ------------------------------------------------------------

class Rollback extends Error {}

/** Ejecuta `fn` en una transaccion que siempre se revierte: cada prueba parte de una base vacia. */
async function inTx(fn: (tx: Tx) => Promise<void>): Promise<void> {
  try {
    await sql.begin(async (tx) => {
      await fn(tx);
      throw new Rollback();
    });
  } catch (error) {
    if (!(error instanceof Rollback)) throw error;
  }
}

/** Exige que `fn` falle con ese SQLSTATE. Usa un savepoint para no abortar la transaccion de la prueba. */
async function violation(tx: Tx, code: string, fn: (sp: Tx) => Promise<unknown>): Promise<void> {
  const error = await tx
    .savepoint(async (sp) => {
      await fn(sp);
    })
    .then(
      () => null,
      (e: unknown) => e,
    );
  expect(error, `debia fallar con ${code}`).not.toBeNull();
  expect((error as { code?: string }).code).toBe(code);
}

function first<T>(rows: readonly T[]): T {
  const row = rows[0];
  if (row === undefined) throw new Error('la consulta no devolvio filas');
  return row;
}

async function newUser(tx: Tx, role: 'owner' | 'member' = 'member'): Promise<string> {
  const username = `u${randomBytes(6).toString('hex')}`;
  const rows = await tx<{ id: string }[]>`
    INSERT INTO users (username, display_name, password_hash, role, adult_declared_at)
    VALUES (${username}, 'Prueba', 'hash', ${role}, now()) RETURNING id`;
  return first(rows).id;
}

async function newDevice(tx: Tx, userId: string): Promise<string> {
  const rows = await tx<{ id: string }[]>`
    INSERT INTO devices (user_id, name, form_factor, os, app_mode)
    VALUES (${userId}, 'Telefono', 'phone', 'android', 'browser') RETURNING id`;
  return first(rows).id;
}

async function newSession(tx: Tx, userId: string, deviceId: string): Promise<void> {
  await tx`
    INSERT INTO auth_sessions (user_id, device_id, token_hash, expires_at)
    VALUES (${userId}, ${deviceId}, ${randomBytes(32)}, now() + interval '1 day')`;
}

async function newWorkout(tx: Tx, userId: string): Promise<string> {
  const id = randomUUID();
  await tx`
    INSERT INTO workouts (id, user_id, started_at, status, client_updated_at)
    VALUES (${id}, ${userId}, now(), 'active', now())`;
  return id;
}

async function newWorkoutExercise(tx: Tx, userId: string, workoutId: string): Promise<string> {
  const id = randomUUID();
  await tx`
    INSERT INTO workout_exercises
      (id, user_id, workout_id, position, exercise_id, exercise_source, exercise_name, tracking_type, client_updated_at)
    VALUES (${id}, ${userId}, ${workoutId}, 0, ${randomUUID()}, 'catalog', 'Press banca', 'weight_reps', now())`;
  return id;
}

async function newSet(tx: Tx, userId: string, workoutExerciseId: string, weightValue: string | null, weightUnit: string | null): Promise<string> {
  const id = randomUUID();
  await tx`
    INSERT INTO workout_sets (id, user_id, workout_exercise_id, position, weight_value, weight_unit, reps, client_updated_at)
    VALUES (${id}, ${userId}, ${workoutExerciseId}, 0, ${weightValue}, ${weightUnit}, 5, now())`;
  return id;
}

async function newConnection(tx: Tx, x: string, y: string, status: 'pending' | 'active' = 'active'): Promise<{ id: string; a: string; b: string }> {
  const [a, b] = x < y ? [x, y] : [y, x];
  const rows = await tx<{ id: string }[]>`
    INSERT INTO connections (user_a, user_b, requested_by, status, accepted_at)
    VALUES (${a}, ${b}, ${a}, ${status}, ${status === 'active' ? new Date() : null}) RETURNING id`;
  return { id: first(rows).id, a, b };
}

async function newCatalogExercise(tx: Tx): Promise<string> {
  await tx`
    INSERT INTO catalog_sources (id, name, license_name, attribution_text, redistributable)
    VALUES ('own', 'Propio', 'Propia', 'Buffalo Gym', true) ON CONFLICT DO NOTHING`;
  const version = first(await tx<{ id: number }[]>`INSERT INTO catalog_versions (source_id, report) VALUES ('own', '{}') RETURNING id`);
  const rows = await tx<{ id: string }[]>`
    INSERT INTO catalog_exercises (source_id, source_key, name, body_part, primary_muscle, equipment, tracking_type, version_id)
    VALUES ('own', ${`ex-${randomBytes(4).toString('hex')}`}, 'Press banca', 'chest', 'pectoral', ${['barbell']}, 'weight_reps', ${version.id})
    RETURNING id`;
  return first(rows).id;
}

async function count(tx: Tx, table: string, column: string, value: string): Promise<number> {
  const rows = await tx<{ n: number }[]>`SELECT count(*)::int AS n FROM ${tx(table)} WHERE ${tx(column)} = ${value}`;
  return first(rows).n;
}

// --- base vacia --------------------------------------------------------------

describe('0001_init, 0002 y 0003 sobre una base vacia', () => {
  it('crea las 23 tablas del esquema y registra las migraciones', async () => {
    const tables = await sql<{ table_name: string }[]>`
      SELECT table_name FROM information_schema.tables
      WHERE table_schema = 'public' AND table_type = 'BASE TABLE' AND table_name <> 'schema_migrations'
      ORDER BY table_name`;
    expect(tables.map((t) => t.table_name)).toEqual([...EXPECTED_TABLES].sort());
    expect(EXPECTED_TABLES).toHaveLength(23);

    const applied = await sql<{ version: string; name: string }[]>`
      SELECT version, name FROM schema_migrations ORDER BY version`;
    expect(applied).toEqual([
      { version: '0001', name: 'init' },
      { version: '0002', name: 'invitation_code_hint' },
      { version: '0003', name: 'user_sync_seq' },
    ]);
  });

  it('tiene exactamente los indices esperados (nombre y definicion)', async () => {
    const rows = await sql<{ indexdef: string }[]>`
      SELECT indexdef FROM pg_indexes
      WHERE schemaname = 'public' AND tablename <> 'schema_migrations' ORDER BY indexname`;
    expect(rows.map((r) => r.indexdef)).toEqual(EXPECTED_INDEXES);
  });

  it('no necesita extensiones', async () => {
    const rows = await sql<{ extname: string }[]>`SELECT extname FROM pg_extension WHERE extname <> 'plpgsql'`;
    expect(rows).toEqual([]);
  });
});

// --- I-1 ----------------------------------------------------------------------

describe('I-1: todo dato personal tiene dueno y se borra con su cuenta', () => {
  it('toda tabla con user_id lo exige y lo une a users con ON DELETE CASCADE', async () => {
    const withUserId = await sql<{ relname: string }[]>`
      SELECT c.relname FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace AND n.nspname = 'public'
      JOIN pg_attribute a ON a.attrelid = c.oid AND a.attname = 'user_id' AND NOT a.attisdropped
      WHERE c.relkind = 'r' ORDER BY c.relname`;
    expect(withUserId.map((r) => r.relname)).toEqual([
      'applied_mutations', 'auth_sessions', 'custom_exercises', 'devices', 'exercise_prefs', 'legal_acceptances',
      'routines', 'share_events', 'user_settings', 'user_sync_state', 'workout_exercises', 'workout_sets', 'workouts',
    ]);

    const offenders = await sql<{ relname: string }[]>`
      SELECT c.relname FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace AND n.nspname = 'public'
      JOIN pg_attribute a ON a.attrelid = c.oid AND a.attname = 'user_id' AND NOT a.attisdropped
      WHERE c.relkind = 'r' AND NOT (
        a.attnotnull AND EXISTS (
          SELECT 1 FROM pg_constraint k
          WHERE k.conrelid = c.oid AND k.contype = 'f' AND k.confrelid = 'users'::regclass
            AND k.conkey = ARRAY[a.attnum] AND k.confdeltype = 'c'))`;
    expect(offenders).toEqual([]);
  });

  it('borrar un usuario no deja filas suyas y desvincula las de otros que solo lo referencian', async () => {
    await inTx(async (tx) => {
      const owner = await newUser(tx, 'owner');
      const user = await newUser(tx);
      const other = await newUser(tx);

      const device = await newDevice(tx, user);
      await newSession(tx, user, device);
      await tx`INSERT INTO legal_acceptances (user_id, document, version) VALUES (${user}, 'terms', '2026-12')`;
      await tx`INSERT INTO applied_mutations (user_id, mutation_id, status) VALUES (${user}, ${randomUUID()}, 'applied')`;
      await tx`INSERT INTO share_events (user_id, counterpart_id, event) VALUES (${user}, ${other}, 'connection_requested')`;
      await tx`INSERT INTO share_events (user_id, counterpart_id, event) VALUES (${other}, ${user}, 'connection_requested')`;
      await tx`INSERT INTO user_settings (user_id, client_updated_at) VALUES (${user}, now())`;
      await tx`
        INSERT INTO exercise_prefs (user_id, exercise_id, exercise_source, client_updated_at)
        VALUES (${user}, ${randomUUID()}, 'catalog', now())`;
      await tx`
        INSERT INTO custom_exercises (id, user_id, name, body_part, primary_muscle, equipment, tracking_type, client_updated_at)
        VALUES (${randomUUID()}, ${user}, 'Mi ejercicio', 'arms', 'biceps', ${['dumbbell']}, 'weight_reps', now())`;
      await tx`INSERT INTO routines (id, user_id, name, client_updated_at) VALUES (${randomUUID()}, ${user}, 'Rutina', now())`;
      const workout = await newWorkout(tx, user);
      const we = await newWorkoutExercise(tx, user, workout);
      await newSet(tx, user, we, '100', 'kg');
      await tx`
        INSERT INTO invitations (created_by, code_hash, expires_at)
        VALUES (${user}, ${randomBytes(32)}, now() + interval '1 day')`;
      const conn = await newConnection(tx, user, other);
      await tx`INSERT INTO share_grants (connection_id, user_a, user_b, owner_id, category) VALUES (${conn.id}, ${conn.a}, ${conn.b}, ${user}, 'records')`;

      // Referencias de otros hacia el usuario: se anulan, no se borran.
      const used = first(await tx<{ id: string }[]>`
        INSERT INTO invitations (created_by, code_hash, expires_at, used_at, used_by)
        VALUES (${owner}, ${randomBytes(32)}, now() + interval '1 day', now(), ${user}) RETURNING id`);
      await tx`INSERT INTO app_settings (updated_by) VALUES (${user})`;

      await tx`DELETE FROM users WHERE id = ${user}`;

      const owned: [string, string][] = [
        ['devices', 'user_id'], ['auth_sessions', 'user_id'], ['legal_acceptances', 'user_id'],
        ['applied_mutations', 'user_id'], ['share_events', 'user_id'], ['user_settings', 'user_id'],
        ['exercise_prefs', 'user_id'], ['custom_exercises', 'user_id'], ['routines', 'user_id'],
        ['workouts', 'user_id'], ['workout_exercises', 'user_id'], ['workout_sets', 'user_id'],
        ['user_sync_state', 'user_id'], ['invitations', 'created_by'], ['connections', 'user_a'], ['connections', 'user_b'],
        ['share_grants', 'owner_id'],
      ];
      for (const [table, column] of owned) {
        expect(await count(tx, table, column, user), `${table}.${column}`).toBe(0);
      }
      expect(await count(tx, 'share_events', 'user_id', other)).toBe(1);
      expect(await count(tx, 'share_events', 'counterpart_id', user)).toBe(0);
      expect(first(await tx<{ used_by: string | null }[]>`SELECT used_by FROM invitations WHERE id = ${used.id}`).used_by).toBeNull();
      expect(await count(tx, 'app_settings', 'updated_by', user)).toBe(0);
    });
  });
});

// --- I-2 ----------------------------------------------------------------------

describe('I-2: un hijo no puede colgar del padre de otra persona', () => {
  it('workout_exercises, workout_sets y auth_sessions rechazan un user_id distinto del padre', async () => {
    await inTx(async (tx) => {
      const alice = await newUser(tx);
      const bob = await newUser(tx);
      const workout = await newWorkout(tx, alice);
      const we = await newWorkoutExercise(tx, alice, workout);
      const aliceDevice = await newDevice(tx, alice);

      await violation(tx, FOREIGN_KEY, (sp) => newWorkoutExercise(sp, bob, workout));
      await violation(tx, FOREIGN_KEY, (sp) => newSet(sp, bob, we, '50', 'kg'));
      await violation(tx, FOREIGN_KEY, (sp) => newSession(sp, bob, aliceDevice));

      // Con el dueno correcto, las mismas filas entran.
      await newSet(tx, alice, we, '50', 'kg');
      await newSession(tx, alice, aliceDevice);
    });
  });

  it('una sesion por dispositivo', async () => {
    await inTx(async (tx) => {
      const user = await newUser(tx);
      const device = await newDevice(tx, user);
      await newSession(tx, user, device);
      await violation(tx, UNIQUE, (sp) => newSession(sp, user, device));
    });
  });
});

// --- I-4, I-5 -------------------------------------------------------------------

describe('I-4: un permiso solo existe en una conexion activa y para alguien del par', () => {
  it('rechaza un tercero como owner_id', async () => {
    await inTx(async (tx) => {
      const [x, y, third] = [await newUser(tx), await newUser(tx), await newUser(tx)];
      const conn = await newConnection(tx, x, y);
      await violation(tx, CHECK, (sp) => sp`
        INSERT INTO share_grants (connection_id, user_a, user_b, owner_id, category)
        VALUES (${conn.id}, ${conn.a}, ${conn.b}, ${third}, 'records')`);

      const exercise = await newCatalogExercise(tx);
      await violation(tx, CHECK, (sp) => sp`
        INSERT INTO share_hidden_exercises (connection_id, user_a, user_b, owner_id, exercise_id)
        VALUES (${conn.id}, ${conn.a}, ${conn.b}, ${third}, ${exercise})`);
    });
  });

  it('rechaza un permiso en una conexion pendiente', async () => {
    await inTx(async (tx) => {
      const [x, y] = [await newUser(tx), await newUser(tx)];
      const pending = await newConnection(tx, x, y, 'pending');
      await violation(tx, FOREIGN_KEY, (sp) => sp`
        INSERT INTO share_grants (connection_id, user_a, user_b, owner_id, category)
        VALUES (${pending.id}, ${pending.a}, ${pending.b}, ${pending.a}, 'records')`);

      const exercise = await newCatalogExercise(tx);
      await violation(tx, FOREIGN_KEY, (sp) => sp`
        INSERT INTO share_hidden_exercises (connection_id, user_a, user_b, owner_id, exercise_id)
        VALUES (${pending.id}, ${pending.a}, ${pending.b}, ${pending.a}, ${exercise})`);
    });
  });

  it('rechaza un par que no corresponde a la conexion y un estado distinto de active', async () => {
    await inTx(async (tx) => {
      const [x, y, z] = [await newUser(tx), await newUser(tx), await newUser(tx)];
      const conn = await newConnection(tx, x, y);
      const [a2, b2] = x < z ? [x, z] : [z, x];
      await violation(tx, FOREIGN_KEY, (sp) => sp`
        INSERT INTO share_grants (connection_id, user_a, user_b, owner_id, category)
        VALUES (${conn.id}, ${a2}, ${b2}, ${x}, 'records')`);
      await violation(tx, CHECK, (sp) => sp`
        INSERT INTO share_grants (connection_id, user_a, user_b, connection_status, owner_id, category)
        VALUES (${conn.id}, ${conn.a}, ${conn.b}, 'pending', ${x}, 'records')`);
    });
  });

  it('acepta un permiso del par en una conexion activa y evita duplicados', async () => {
    await inTx(async (tx) => {
      const [x, y] = [await newUser(tx), await newUser(tx)];
      const conn = await newConnection(tx, x, y);
      await tx`INSERT INTO share_grants (connection_id, user_a, user_b, owner_id, category) VALUES (${conn.id}, ${conn.a}, ${conn.b}, ${x}, 'records')`;
      await tx`INSERT INTO share_grants (connection_id, user_a, user_b, owner_id, category) VALUES (${conn.id}, ${conn.a}, ${conn.b}, ${y}, 'records')`;
      await violation(tx, UNIQUE, (sp) => sp`
        INSERT INTO share_grants (connection_id, user_a, user_b, owner_id, category)
        VALUES (${conn.id}, ${conn.a}, ${conn.b}, ${x}, 'records')`);
    });
  });
});

describe('I-5: revocar borra todos los permisos', () => {
  it('borrar la conexion elimina grants y ejercicios ocultos por CASCADE', async () => {
    await inTx(async (tx) => {
      const [x, y] = [await newUser(tx), await newUser(tx)];
      const other = await newUser(tx);
      const conn = await newConnection(tx, x, y);
      const kept = await newConnection(tx, x, other);
      const exercise = await newCatalogExercise(tx);

      for (const [c, owner] of [[conn, x], [conn, y], [kept, x]] as const) {
        await tx`INSERT INTO share_grants (connection_id, user_a, user_b, owner_id, category) VALUES (${c.id}, ${c.a}, ${c.b}, ${owner}, 'records')`;
        await tx`INSERT INTO share_grants (connection_id, user_a, user_b, owner_id, category) VALUES (${c.id}, ${c.a}, ${c.b}, ${owner}, 'consistency')`;
        await tx`INSERT INTO share_hidden_exercises (connection_id, user_a, user_b, owner_id, exercise_id) VALUES (${c.id}, ${c.a}, ${c.b}, ${owner}, ${exercise})`;
      }
      expect(await count(tx, 'share_grants', 'connection_id', conn.id)).toBe(4);
      expect(await count(tx, 'share_hidden_exercises', 'connection_id', conn.id)).toBe(2);

      await tx`DELETE FROM connections WHERE id = ${conn.id}`;

      expect(await count(tx, 'share_grants', 'connection_id', conn.id)).toBe(0);
      expect(await count(tx, 'share_hidden_exercises', 'connection_id', conn.id)).toBe(0);
      // La otra conexion no se toca.
      expect(await count(tx, 'share_grants', 'connection_id', kept.id)).toBe(2);
      expect(await count(tx, 'share_hidden_exercises', 'connection_id', kept.id)).toBe(1);
    });
  });
});

// --- I-6 ----------------------------------------------------------------------

describe('I-6: un solo dueno', () => {
  it('un segundo owner falla por users_one_owner', async () => {
    await inTx(async (tx) => {
      await newUser(tx, 'owner');
      const error = await tx
        .savepoint(async (sp) => {
          await newUser(sp, 'owner');
        })
        .then(() => null, (e: unknown) => e as { code?: string; constraint_name?: string });
      expect(error?.code).toBe(UNIQUE);
      expect(error?.constraint_name).toBe('users_one_owner');
      await newUser(tx, 'member');
      await newUser(tx, 'member');
    });
  });

  it('el owner no puede estar desactivado y el estado exige disabled_at', async () => {
    await inTx(async (tx) => {
      const owner = await newUser(tx, 'owner');
      const member = await newUser(tx);
      await violation(tx, CHECK, (sp) => sp`UPDATE users SET status = 'disabled', disabled_at = now() WHERE id = ${owner}`);
      await violation(tx, CHECK, (sp) => sp`UPDATE users SET status = 'disabled' WHERE id = ${member}`);
      await tx`UPDATE users SET status = 'disabled', disabled_at = now() WHERE id = ${member}`;
    });
  });
});

// --- conexiones: user_a < user_b ----------------------------------------------------

describe('connections', () => {
  it('exige user_a < user_b y una sola conexion por par', async () => {
    await inTx(async (tx) => {
      const [x, y] = [await newUser(tx), await newUser(tx)];
      const [a, b] = x < y ? [x, y] : [y, x];

      await violation(tx, CHECK, (sp) => sp`
        INSERT INTO connections (user_a, user_b, requested_by, status) VALUES (${b}, ${a}, ${a}, 'pending')`);
      await violation(tx, CHECK, (sp) => sp`
        INSERT INTO connections (user_a, user_b, requested_by, status) VALUES (${a}, ${a}, ${a}, 'pending')`);

      await tx`INSERT INTO connections (user_a, user_b, requested_by, status) VALUES (${a}, ${b}, ${b}, 'pending')`;
      await violation(tx, UNIQUE, (sp) => sp`
        INSERT INTO connections (user_a, user_b, requested_by, status) VALUES (${a}, ${b}, ${a}, 'pending')`);
    });
  });

  it('requested_by debe ser del par y accepted_at coincide con el estado active', async () => {
    await inTx(async (tx) => {
      const [x, y, third] = [await newUser(tx), await newUser(tx), await newUser(tx)];
      const [a, b] = x < y ? [x, y] : [y, x];
      await violation(tx, CHECK, (sp) => sp`
        INSERT INTO connections (user_a, user_b, requested_by, status) VALUES (${a}, ${b}, ${third}, 'pending')`);
      await violation(tx, CHECK, (sp) => sp`
        INSERT INTO connections (user_a, user_b, requested_by, status) VALUES (${a}, ${b}, ${a}, 'active')`);
      await violation(tx, CHECK, (sp) => sp`
        INSERT INTO connections (user_a, user_b, requested_by, status, accepted_at) VALUES (${a}, ${b}, ${a}, 'pending', now())`);
    });
  });
});

// --- trigger seq ---------------------------------------------------------------------

describe('trigger de sincronizacion (seq y updated_at)', () => {
  it('las 7 tablas tienen trigger BEFORE INSERT OR UPDATE, columnas comunes e indice (user_id, seq)', async () => {
    const triggers = await sql<{ table_name: string; tgname: string }[]>`
      SELECT c.relname AS table_name, t.tgname FROM pg_trigger t
      JOIN pg_class c ON c.oid = t.tgrelid
      WHERE NOT t.tgisinternal AND t.tgfoid = 'bg_touch_sync_row'::regproc
        AND (t.tgtype & 2) = 2 AND (t.tgtype & 1) = 1 AND (t.tgtype & 4) = 4 AND (t.tgtype & 16) = 16
      ORDER BY c.relname`;
    expect(triggers.map((t) => t.table_name)).toEqual([...SYNC_TABLES].sort());
    for (const t of triggers) expect(t.tgname).toBe(`${t.table_name}_touch`);

    const withSeq = await sql<{ table_name: string }[]>`
      SELECT table_name FROM information_schema.columns
      WHERE table_schema = 'public' AND column_name = 'seq' AND is_nullable = 'NO' AND data_type = 'bigint'
      ORDER BY table_name`;
    expect(withSeq.map((t) => t.table_name)).toEqual([...SYNC_TABLES].sort());

    const indexes = await sql<{ indexname: string }[]>`
      SELECT indexname FROM pg_indexes WHERE schemaname = 'public' AND indexname ~ '_user_seq$' ORDER BY indexname`;
    expect(indexes.map((i) => i.indexname)).toEqual(SYNC_TABLES.map((t) => `${t}_user_seq`).sort());
  });

  it('asigna seq creciente del contador del usuario, comun a sus 7 tablas, e ignora el que envie el cliente', async () => {
    await inTx(async (tx) => {
      const user = await newUser(tx);
      const lastSeq = async (): Promise<bigint> =>
        BigInt(first(await tx<{ last_seq: string }[]>`SELECT last_seq::text FROM user_sync_state WHERE user_id = ${user}`).last_seq);
      // Un usuario sin cambios no tiene fila: su primer cambio la crea con 1 (ADR 0013).
      expect(await tx`SELECT 1 FROM user_sync_state WHERE user_id = ${user}`).toHaveLength(0);
      const insert = async (): Promise<bigint> => {
        // -1 es un valor imposible para el contador: si el trigger lo respetara, se veria.
        const row = first(await tx<{ seq: string }[]>`
          INSERT INTO routines (id, user_id, name, client_updated_at, seq)
          VALUES (${randomUUID()}, ${user}, 'R', now(), -1) RETURNING seq`);
        return BigInt(row.seq);
      };
      const s1 = await insert();
      const s2 = await insert();
      expect(s1).toBe(1n);
      expect(s2).toBe(2n);

      // Las demas tablas del mismo usuario comparten su contador.
      const workoutId = await newWorkout(tx, user);
      const w = BigInt(first(await tx<{ seq: string }[]>`SELECT seq FROM workouts WHERE id = ${workoutId}`).seq);
      expect(w).toBe(3n);
      const we = await newWorkoutExercise(tx, user, workoutId);
      const wset = await newSet(tx, user, we, '100', 'kg');
      const seqs = await tx<{ seq: string }[]>`
        SELECT seq::text FROM workout_exercises WHERE id = ${we}
        UNION ALL SELECT seq::text FROM workout_sets WHERE id = ${wset}`;
      expect(seqs.map((r) => BigInt(r.seq)).sort()).toEqual([4n, 5n]);
      expect(await lastSeq()).toBe(5n);
    });
  });

  it('el contador es por usuario: lo que escribe B no cambia el seq ni el contador de A', async () => {
    await inTx(async (tx) => {
      const a = await newUser(tx);
      const b = await newUser(tx);
      const insert = async (user: string): Promise<bigint> =>
        BigInt(first(await tx<{ seq: string }[]>`
          INSERT INTO routines (id, user_id, name, client_updated_at) VALUES (${randomUUID()}, ${user}, 'R', now()) RETURNING seq`).seq);
      expect(await insert(a)).toBe(1n);
      for (let i = 0; i < 5; i += 1) await insert(b);
      // Sin huecos: B escribio 5 veces entre medias y A recibe el siguiente.
      expect(await insert(a)).toBe(2n);
      const states = await tx<{ user_id: string; last_seq: string }[]>`
        SELECT user_id, last_seq::text FROM user_sync_state WHERE user_id IN ${tx([a, b])}`;
      expect(Object.fromEntries(states.map((s) => [s.user_id, s.last_seq]))).toEqual({ [a]: '2', [b]: '5' });
    });
  });

  it('un upsert que actualiza consume 2 del contador propio; uno que no escribe (stale), 1', async () => {
    await inTx(async (tx) => {
      const user = await newUser(tx);
      const id = randomUUID();
      const upsert = async (clientUpdatedAt: string): Promise<void> => {
        await tx`
          INSERT INTO routines (id, user_id, name, client_updated_at) VALUES (${id}, ${user}, 'R', ${clientUpdatedAt})
          ON CONFLICT (id) DO UPDATE SET name = excluded.name, client_updated_at = excluded.client_updated_at
          WHERE routines.user_id = ${user} AND routines.client_updated_at < excluded.client_updated_at`;
      };
      const last = async (): Promise<number> =>
        Number(first(await tx<{ last_seq: string }[]>`SELECT last_seq::text FROM user_sync_state WHERE user_id = ${user}`).last_seq);
      await upsert('2026-01-01T00:00:00Z');
      expect(await last()).toBe(1);
      await upsert('2026-01-02T00:00:00Z'); // actualiza: BEFORE INSERT y luego BEFORE UPDATE
      expect(await last()).toBe(3);
      await upsert('2026-01-01T00:00:00Z'); // stale: solo el BEFORE INSERT
      expect(await last()).toBe(4);
      // La fila guarda el ultimo seq que se le asigno, no el del intento.
      expect(first(await tx<{ seq: string }[]>`SELECT seq::text FROM routines WHERE id = ${id}`).seq).toBe('3');
    });
  });

  it('un savepoint revertido devuelve su incremento al contador', async () => {
    await inTx(async (tx) => {
      const user = await newUser(tx);
      await tx`INSERT INTO routines (id, user_id, name, client_updated_at) VALUES (${randomUUID()}, ${user}, 'R', now())`;
      const rolledBack = await tx
        .savepoint(async (sp) => {
          await sp`INSERT INTO routines (id, user_id, name, client_updated_at) VALUES (${randomUUID()}, ${user}, 'R', now())`;
          await sp`INSERT INTO routines (id, user_id, name, client_updated_at) VALUES (${randomUUID()}, ${user}, 'R', now())`;
          throw new Rollback();
        })
        .then(() => false, (e: unknown) => e instanceof Rollback);
      expect(rolledBack).toBe(true);
      expect(first(await tx<{ last_seq: string }[]>`SELECT last_seq::text FROM user_sync_state WHERE user_id = ${user}`).last_seq).toBe('1');
      const next = first(await tx<{ seq: string }[]>`
        INSERT INTO routines (id, user_id, name, client_updated_at) VALUES (${randomUUID()}, ${user}, 'R', now()) RETURNING seq`);
      expect(next.seq).toBe('2');
    });
  });

  it('una fila sincronizable no cambia de usuario (check_violation) y no consume contador', async () => {
    await inTx(async (tx) => {
      const a = await newUser(tx);
      const b = await newUser(tx);
      const id = randomUUID();
      await tx`INSERT INTO routines (id, user_id, name, client_updated_at) VALUES (${id}, ${a}, 'R', now())`;
      const before = await tx<{ user_id: string; last_seq: string }[]>`
        SELECT user_id, last_seq::text FROM user_sync_state ORDER BY user_id`;
      await violation(tx, CHECK, async (sp) => {
        await sp`UPDATE routines SET user_id = ${b} WHERE id = ${id}`;
      });
      expect(first(await tx<{ user_id: string }[]>`SELECT user_id FROM routines WHERE id = ${id}`).user_id).toBe(a);
      expect(await tx<{ user_id: string; last_seq: string }[]>`SELECT user_id, last_seq::text FROM user_sync_state ORDER BY user_id`).toEqual(before);
      // Actualizar otras columnas sigue permitido.
      await tx`UPDATE routines SET name = 'R2' WHERE id = ${id}`;
    });
  });

  it('borrar la cuenta borra su fila de user_sync_state y no toca la de otros', async () => {
    await inTx(async (tx) => {
      const a = await newUser(tx);
      const b = await newUser(tx);
      await tx`INSERT INTO routines (id, user_id, name, client_updated_at) VALUES (${randomUUID()}, ${a}, 'R', now())`;
      await tx`INSERT INTO routines (id, user_id, name, client_updated_at) VALUES (${randomUUID()}, ${b}, 'R', now())`;
      expect(await count(tx, 'user_sync_state', 'user_id', a)).toBe(1);
      await tx`DELETE FROM users WHERE id = ${a}`;
      expect(await count(tx, 'user_sync_state', 'user_id', a)).toBe(0);
      expect(await count(tx, 'user_sync_state', 'user_id', b)).toBe(1);
    });
  });

  it('user_sync_state rechaza un contador negativo', async () => {
    await inTx(async (tx) => {
      const user = await newUser(tx);
      await violation(tx, CHECK, async (sp) => {
        await sp`INSERT INTO user_sync_state (user_id, last_seq) VALUES (${user}, -1)`;
      });
    });
  });

  it('cada UPDATE reasigna seq y refresca updated_at, aunque el cliente mande otros valores', async () => {
    await inTx(async (tx) => {
      const user = await newUser(tx);
      const id = randomUUID();
      const row = first(await tx<{ seq: string; fresh: boolean }[]>`
        INSERT INTO routines (id, user_id, name, client_updated_at, updated_at)
        VALUES (${id}, ${user}, 'R', now(), '2000-01-01') RETURNING seq, updated_at >= now() AS fresh`);
      expect(row.fresh).toBe(true);

      const after = first(await tx<{ seq: string; fresh: boolean }[]>`
        UPDATE routines SET name = 'R2', seq = 0, updated_at = '2000-01-01' WHERE id = ${id}
        RETURNING seq, updated_at >= now() AS fresh`);
      expect(after.fresh).toBe(true);
      expect(BigInt(after.seq)).toBeGreaterThan(BigInt(row.seq));

      // Una lapida tambien es un cambio y avanza el cursor del pull.
      const tomb = first(await tx<{ seq: string }[]>`UPDATE routines SET deleted_at = now() WHERE id = ${id} RETURNING seq`);
      expect(BigInt(tomb.seq)).toBeGreaterThan(BigInt(after.seq));
    });
  });

  it('user_settings y exercise_prefs (sin columna id) tambien reciben seq', async () => {
    await inTx(async (tx) => {
      const user = await newUser(tx);
      const settings = first(await tx<{ seq: string }[]>`INSERT INTO user_settings (user_id, client_updated_at) VALUES (${user}, now()) RETURNING seq`);
      const prefs = first(await tx<{ seq: string }[]>`
        INSERT INTO exercise_prefs (user_id, exercise_id, exercise_source, client_updated_at)
        VALUES (${user}, ${randomUUID()}, 'custom', now()) RETURNING seq`);
      expect(BigInt(prefs.seq)).toBeGreaterThan(BigInt(settings.seq));
    });
  });
});

// --- peso exacto (ADR 0010) ---------------------------------------------------------------

describe('workout_sets: peso (ADR 0010)', () => {
  async function withSet(fn: (tx: Tx, user: string, we: string) => Promise<void>): Promise<void> {
    await inTx(async (tx) => {
      const user = await newUser(tx);
      const we = await newWorkoutExercise(tx, user, await newWorkout(tx, user));
      await fn(tx, user, we);
    });
  }

  it('weight_kg es una columna generada STORED', async () => {
    const col = first(await sql<{ attgenerated: string }[]>`
      SELECT attgenerated FROM pg_attribute WHERE attrelid = 'workout_sets'::regclass AND attname = 'weight_kg'`);
    expect(col.attgenerated).toBe('s');
  });

  it('135 lb = 61,23496995 kg exacto, sin redondear', async () => {
    await withSet(async (tx, user, we) => {
      const id = await newSet(tx, user, we, '135', 'lb');
      const row = first(await tx<{ exact: boolean; text: string }[]>`
        SELECT weight_kg = 61.23496995 AS exact, weight_kg::text AS text FROM workout_sets WHERE id = ${id}`);
      expect(row.exact).toBe(true);
      expect(Number(row.text)).toBe(61.23496995);
    });
  });

  it('kg se copia tal cual, lb con decimas se convierte exacto y sin peso queda nulo', async () => {
    await withSet(async (tx, user, we) => {
      const kg = await newSet(tx, user, we, '100', 'kg');
      const kg2 = await newSet(tx, user, we, '60.25', 'kg');
      const lb = await newSet(tx, user, we, '220.5', 'lb');
      const none = await newSet(tx, user, we, null, null);
      const rows = await tx<{ id: string; weight_kg: string | null; exact: boolean | null }[]>`
        SELECT id, weight_kg, CASE id
          WHEN ${kg} THEN weight_kg = 100
          WHEN ${kg2} THEN weight_kg = 60.25
          WHEN ${lb} THEN weight_kg = 100.017117585
        END AS exact
        FROM workout_sets WHERE id IN (${kg}, ${kg2}, ${lb}, ${none})`;
      const byId = new Map(rows.map((r) => [r.id, r]));
      expect(byId.get(kg)?.exact).toBe(true);
      expect(byId.get(kg2)?.exact).toBe(true);
      expect(byId.get(lb)?.exact).toBe(true);
      expect(byId.get(none)?.weight_kg).toBeNull();
    });
  });

  it('recalcula weight_kg al corregir la serie y no deja escribirlo a mano', async () => {
    await withSet(async (tx, user, we) => {
      const id = await newSet(tx, user, we, '100', 'kg');
      await tx`UPDATE workout_sets SET weight_value = 135, weight_unit = 'lb' WHERE id = ${id}`;
      const row = first(await tx<{ exact: boolean }[]>`SELECT weight_kg = 61.23496995 AS exact FROM workout_sets WHERE id = ${id}`);
      expect(row.exact).toBe(true);
      await violation(tx, GENERATED_COLUMN, (sp) => sp`UPDATE workout_sets SET weight_kg = 1 WHERE id = ${id}`);
    });
  });

  it('rechaza lb con 2 decimales y acepta 1 decimal', async () => {
    await withSet(async (tx, user, we) => {
      await violation(tx, CHECK, (sp) => newSet(sp, user, we, '135.25', 'lb'));
      await violation(tx, CHECK, (sp) => newSet(sp, user, we, '135.05', 'lb'));
      await newSet(tx, user, we, '135.2', 'lb');
      await newSet(tx, user, we, '135', 'lb');
    });
  });

  it('respeta los topes: 1000 kg y 2204,6 lb', async () => {
    await withSet(async (tx, user, we) => {
      await newSet(tx, user, we, '1000', 'kg');
      await newSet(tx, user, we, '2204.6', 'lb');
      await violation(tx, CHECK, (sp) => newSet(sp, user, we, '1000.01', 'kg'));
      await violation(tx, CHECK, (sp) => newSet(sp, user, we, '2204.7', 'lb'));
    });
  });

  it('kg admite 2 decimales', async () => {
    await withSet(async (tx, user, we) => {
      await newSet(tx, user, we, '100.25', 'kg');
    });
  });

  it('exige valor y unidad juntos, y valor mayor que 0', async () => {
    await withSet(async (tx, user, we) => {
      await violation(tx, CHECK, (sp) => newSet(sp, user, we, '50', null));
      await violation(tx, CHECK, (sp) => newSet(sp, user, we, null, 'kg'));
      await violation(tx, CHECK, (sp) => newSet(sp, user, we, '0', 'kg'));
      await violation(tx, CHECK, (sp) => newSet(sp, user, we, '-5', 'lb'));
      await violation(tx, CHECK, (sp) => newSet(sp, user, we, '50', 'stone'));
    });
  });
});

// --- otras restricciones del esquema ------------------------------------------------------

describe('restricciones de cuentas y datos', () => {
  it('username en minusculas con el formato permitido', async () => {
    await inTx(async (tx) => {
      const insert = (sp: Tx, username: string) => sp`
        INSERT INTO users (username, display_name, password_hash, role, adult_declared_at)
        VALUES (${username}, 'X', 'h', 'member', now())`;
      await violation(tx, CHECK, (sp) => insert(sp, 'Ana'));
      await violation(tx, CHECK, (sp) => insert(sp, 'ab'));
      await violation(tx, CHECK, (sp) => insert(sp, 'con espacio'));
      await insert(tx, 'ana.perez-1');
      await violation(tx, UNIQUE, (sp) => insert(sp, 'ana.perez-1'));
    });
  });

  it('app_settings admite una sola fila y respeta el tope de cuentas', async () => {
    await inTx(async (tx) => {
      await tx`INSERT INTO app_settings DEFAULT VALUES`;
      expect(first(await tx<{ max_accounts: number }[]>`SELECT max_accounts FROM app_settings`).max_accounts).toBe(10);
      await violation(tx, UNIQUE, (sp) => sp`INSERT INTO app_settings DEFAULT VALUES`);
      await violation(tx, CHECK, (sp) => sp`INSERT INTO app_settings (id) VALUES (false)`);
      await violation(tx, CHECK, (sp) => sp`UPDATE app_settings SET max_accounts = 51`);
      await violation(tx, CHECK, (sp) => sp`UPDATE app_settings SET max_accounts = 0`);
    });
  });

  it('routines.items debe ser un arreglo de hasta 50 elementos', async () => {
    await inTx(async (tx) => {
      const user = await newUser(tx);
      const insert = (sp: Tx, items: postgres.JSONValue) => sp`
        INSERT INTO routines (id, user_id, name, items, client_updated_at)
        VALUES (${randomUUID()}, ${user}, 'R', ${sp.json(items)}, now())`;
      await insert(tx, Array.from({ length: 50 }, (_, i) => ({ i })));
      await violation(tx, CHECK, (sp) => insert(sp, Array.from({ length: 51 }, (_, i) => ({ i }))));
      await violation(tx, CHECK, (sp) => insert(sp, { no: 'arreglo' }));
    });
  });

  it('workouts: una sesion terminada necesita ended_at y no termina antes de empezar', async () => {
    await inTx(async (tx) => {
      const user = await newUser(tx);
      const insert = (sp: Tx, status: string, endedAt: string | null) => sp`
        INSERT INTO workouts (id, user_id, started_at, ended_at, status, client_updated_at)
        VALUES (${randomUUID()}, ${user}, '2026-12-06T10:00:00Z', ${endedAt}, ${status}, now())`;
      await violation(tx, CHECK, (sp) => insert(sp, 'finished', null));
      await violation(tx, CHECK, (sp) => insert(sp, 'finished', '2026-12-06T09:00:00Z'));
      await insert(tx, 'finished', '2026-12-06T11:00:00Z');
      await insert(tx, 'active', null);
    });
  });

  it('catalogo: un ejercicio retirado puede tener reemplazo; uno publicado no', async () => {
    await inTx(async (tx) => {
      const a = await newCatalogExercise(tx);
      const b = await newCatalogExercise(tx);
      await violation(tx, CHECK, (sp) => sp`UPDATE catalog_exercises SET replaced_by = ${b} WHERE id = ${a}`);
      await tx`UPDATE catalog_exercises SET status = 'retired', replaced_by = ${b} WHERE id = ${a}`;
      await violation(tx, CHECK, (sp) => sp`UPDATE catalog_exercises SET instructions = ${['uno', 'dos']} WHERE id = ${b}`);
    });
  });

  it('invitaciones: expiran despues de crearse y no se usan y revocan a la vez', async () => {
    await inTx(async (tx) => {
      const owner = await newUser(tx, 'owner');
      const insert = (sp: Tx, extra: { expires: string; used?: boolean; revoked?: boolean }) => sp`
        INSERT INTO invitations (created_by, code_hash, created_at, expires_at, used_at, revoked_at)
        VALUES (${owner}, ${randomBytes(32)}, '2026-12-01T00:00:00Z', ${extra.expires},
                ${extra.used ? new Date('2026-12-02T00:00:00Z') : null}, ${extra.revoked ? new Date('2026-12-02T00:00:00Z') : null})`;
      await violation(tx, CHECK, (sp) => insert(sp, { expires: '2026-11-30T00:00:00Z' }));
      await violation(tx, CHECK, (sp) => insert(sp, { expires: '2026-12-08T00:00:00Z', used: true, revoked: true }));
      await insert(tx, { expires: '2026-12-08T00:00:00Z' });
    });
  });
});

// --- I-3 (a nivel de esquema) --------------------------------------------------------------

describe('I-3: un upsert no puede pisar filas ajenas', () => {
  // Cada persona tiene su propio padre: el hijo siempre cuelga de un padre propio.
  interface Person {
    user: string;
    workout: string;
    we: string;
  }
  async function newPerson(tx: Tx): Promise<Person> {
    const user = await newUser(tx);
    const workout = await newWorkout(tx, user);
    return { user, workout, we: await newWorkoutExercise(tx, user, workout) };
  }

  // El patron de la API: INSERT ... ON CONFLICT (id) DO UPDATE ... WHERE t.user_id = $sesion.
  // `marker` cambia en la fila si el upsert la actualiza. Devuelve las filas afectadas.
  interface Entity {
    table: string;
    markerColumn: string;
    upsert: (tx: Tx, id: string, p: Person, marker: string) => Promise<number>;
  }
  const entities: Entity[] = [
    {
      table: 'custom_exercises',
      markerColumn: 'name',
      upsert: async (tx, id, p, marker) =>
        (await tx`
          INSERT INTO custom_exercises (id, user_id, name, body_part, primary_muscle, equipment, tracking_type, client_updated_at)
          VALUES (${id}, ${p.user}, ${marker}, 'arms', 'biceps', ${['dumbbell']}, 'reps', now())
          ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, client_updated_at = EXCLUDED.client_updated_at
          WHERE custom_exercises.user_id = ${p.user} RETURNING id`).length,
    },
    {
      table: 'routines',
      markerColumn: 'name',
      upsert: async (tx, id, p, marker) =>
        (await tx`
          INSERT INTO routines (id, user_id, name, client_updated_at)
          VALUES (${id}, ${p.user}, ${marker}, now())
          ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, client_updated_at = EXCLUDED.client_updated_at
          WHERE routines.user_id = ${p.user} RETURNING id`).length,
    },
    {
      table: 'workouts',
      markerColumn: 'notes',
      upsert: async (tx, id, p, marker) =>
        (await tx`
          INSERT INTO workouts (id, user_id, started_at, status, notes, client_updated_at)
          VALUES (${id}, ${p.user}, now(), 'active', ${marker}, now())
          ON CONFLICT (id) DO UPDATE SET notes = EXCLUDED.notes, client_updated_at = EXCLUDED.client_updated_at
          WHERE workouts.user_id = ${p.user} RETURNING id`).length,
    },
    {
      table: 'workout_exercises',
      markerColumn: 'exercise_name',
      upsert: async (tx, id, p, marker) =>
        (await tx`
          INSERT INTO workout_exercises
            (id, user_id, workout_id, position, exercise_id, exercise_source, exercise_name, tracking_type, client_updated_at)
          VALUES (${id}, ${p.user}, ${p.workout}, 1, ${randomUUID()}, 'catalog', ${marker}, 'reps', now())
          ON CONFLICT (id) DO UPDATE SET exercise_name = EXCLUDED.exercise_name, client_updated_at = EXCLUDED.client_updated_at
          WHERE workout_exercises.user_id = ${p.user} RETURNING id`).length,
    },
    {
      table: 'workout_sets',
      markerColumn: 'reps',
      upsert: async (tx, id, p, marker) =>
        (await tx`
          INSERT INTO workout_sets (id, user_id, workout_exercise_id, position, reps, client_updated_at)
          VALUES (${id}, ${p.user}, ${p.we}, 1, ${Number(marker)}, now())
          ON CONFLICT (id) DO UPDATE SET reps = EXCLUDED.reps, client_updated_at = EXCLUDED.client_updated_at
          WHERE workout_sets.user_id = ${p.user} RETURNING id`).length,
    },
  ];

  async function snapshot(tx: Tx, table: string, markerColumn: string, id: string): Promise<{ owner: string; marker: string; seq: string }[]> {
    return tx<{ owner: string; marker: string; seq: string }[]>`
      SELECT user_id::text AS owner, ${tx(markerColumn)}::text AS marker, seq::text AS seq FROM ${tx(table)} WHERE id = ${id}`;
  }

  it.each(entities)('$table: el upsert de otra persona sobre un id existente no devuelve filas ni cambia nada', async (entity) => {
    await inTx(async (tx) => {
      const alice = await newPerson(tx);
      const bob = await newPerson(tx);
      const id = randomUUID();
      const m = (n: number): string => (entity.table === 'workout_sets' ? String(n) : `marca-${n}`);

      expect(await entity.upsert(tx, id, alice, m(1))).toBe(1);
      const before = await snapshot(tx, entity.table, entity.markerColumn, id);
      expect(before).toEqual([{ owner: alice.user, marker: m(1), seq: before[0]?.seq }]);

      // Bob intenta pisar el id de Alice: 0 filas (la API responde NOT_FOUND) y la fila no cambia.
      expect(await entity.upsert(tx, id, bob, m(2))).toBe(0);
      expect(await snapshot(tx, entity.table, entity.markerColumn, id)).toEqual(before);

      // El dueno si puede actualizar su propia fila.
      expect(await entity.upsert(tx, id, alice, m(3))).toBe(1);
      const after = await snapshot(tx, entity.table, entity.markerColumn, id);
      expect(after[0]?.marker).toBe(m(3));
      expect(after[0]?.owner).toBe(alice.user);
    });
  });

  it('exercise_prefs y user_settings: la clave incluye user_id, asi que no hay fila ajena que pisar', async () => {
    await inTx(async (tx) => {
      const alice = await newUser(tx);
      const bob = await newUser(tx);
      const exerciseId = randomUUID();

      const prefs = (user: string, note: string) => tx`
        INSERT INTO exercise_prefs (user_id, exercise_id, exercise_source, note, client_updated_at)
        VALUES (${user}, ${exerciseId}, 'catalog', ${note}, now())
        ON CONFLICT (user_id, exercise_id) DO UPDATE SET note = EXCLUDED.note, client_updated_at = EXCLUDED.client_updated_at
        RETURNING user_id`;
      await prefs(alice, 'de alice');
      await prefs(bob, 'de bob');
      const notes = await tx<{ user_id: string; note: string }[]>`SELECT user_id, note FROM exercise_prefs WHERE exercise_id = ${exerciseId}`;
      expect(new Map(notes.map((n) => [n.user_id, n.note]))).toEqual(new Map([[alice, 'de alice'], [bob, 'de bob']]));

      const settings = (user: string, unit: string) => tx`
        INSERT INTO user_settings (user_id, weight_unit, client_updated_at) VALUES (${user}, ${unit}, now())
        ON CONFLICT (user_id) DO UPDATE SET weight_unit = EXCLUDED.weight_unit, client_updated_at = EXCLUDED.client_updated_at
        RETURNING user_id`;
      await settings(alice, 'kg');
      await settings(bob, 'lb');
      const units = await tx<{ user_id: string; weight_unit: string }[]>`SELECT user_id, weight_unit FROM user_settings`;
      expect(new Map(units.map((u) => [u.user_id, u.weight_unit]))).toEqual(new Map([[alice, 'kg'], [bob, 'lb']]));
    });
  });
});

// --- restricciones adicionales (rangos, enumeraciones y claves) ---------------------------

describe('restricciones adicionales', () => {
  async function withWorkoutExercise(fn: (tx: Tx, user: string, workout: string, we: string) => Promise<void>): Promise<void> {
    await inTx(async (tx) => {
      const user = await newUser(tx);
      const workout = await newWorkout(tx, user);
      await fn(tx, user, workout, await newWorkoutExercise(tx, user, workout));
    });
  }

  it('invitations: used_by exige used_at', async () => {
    await inTx(async (tx) => {
      const owner = await newUser(tx, 'owner');
      const member = await newUser(tx);
      await violation(tx, CHECK, (sp) => sp`
        INSERT INTO invitations (created_by, code_hash, expires_at, used_by)
        VALUES (${owner}, ${randomBytes(32)}, now() + interval '1 day', ${member})`);
      await tx`
        INSERT INTO invitations (created_by, code_hash, expires_at, used_at, used_by)
        VALUES (${owner}, ${randomBytes(32)}, now() + interval '1 day', now(), ${member})`;
    });
  });

  it('invitations: code_hint es opcional, de 1 a 8 caracteres', async () => {
    const column = await sql<{ data_type: string; is_nullable: string; column_default: string | null }[]>`
      SELECT data_type, is_nullable, column_default FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'invitations' AND column_name = 'code_hint'`;
    expect(column).toEqual([{ data_type: 'text', is_nullable: 'YES', column_default: null }]);

    await inTx(async (tx) => {
      const owner = await newUser(tx, 'owner');
      const insert = (hint: string | null) => (sp: Tx) => sp`
        INSERT INTO invitations (created_by, code_hash, expires_at, code_hint)
        VALUES (${owner}, ${randomBytes(32)}, now() + interval '1 day', ${hint})`;
      await insert(null)(tx);
      await insert('a')(tx);
      await insert('12345678')(tx);
      await violation(tx, CHECK, insert(''));
      await violation(tx, CHECK, insert('123456789'));
    });
  });

  it('invitations: code_hash es unico', async () => {
    await inTx(async (tx) => {
      const owner = await newUser(tx, 'owner');
      const hash = randomBytes(32);
      const insert = (sp: Tx) => sp`
        INSERT INTO invitations (created_by, code_hash, expires_at) VALUES (${owner}, ${hash}, now() + interval '1 day')`;
      await insert(tx);
      await violation(tx, UNIQUE, insert);
    });
  });

  it('share_hidden_exercises: exercise_id debe existir en el catalogo', async () => {
    await inTx(async (tx) => {
      const [x, y] = [await newUser(tx), await newUser(tx)];
      const conn = await newConnection(tx, x, y);
      await violation(tx, FOREIGN_KEY, (sp) => sp`
        INSERT INTO share_hidden_exercises (connection_id, user_a, user_b, owner_id, exercise_id)
        VALUES (${conn.id}, ${conn.a}, ${conn.b}, ${x}, ${randomUUID()})`);
    });
  });

  it('legal_acceptances: clave (user, document, version), documento y version validos', async () => {
    await inTx(async (tx) => {
      const user = await newUser(tx);
      const insert = (sp: Tx, document: string, version: string) => sp`
        INSERT INTO legal_acceptances (user_id, document, version) VALUES (${user}, ${document}, ${version})`;
      await insert(tx, 'terms', '2026-12');
      await insert(tx, 'privacy', '2026-12');
      await insert(tx, 'terms', '2027-01');
      await violation(tx, UNIQUE, (sp) => insert(sp, 'terms', '2026-12'));
      await violation(tx, CHECK, (sp) => insert(sp, 'cookies', '2026-12'));
      await violation(tx, CHECK, (sp) => insert(sp, 'terms', ''));
      await violation(tx, CHECK, (sp) => insert(sp, 'terms', 'v'.repeat(21)));
    });
  });

  it('devices: enumeraciones, longitud del nombre, os_major y pending_count', async () => {
    await inTx(async (tx) => {
      const user = await newUser(tx);
      const insert = (sp: Tx, c: { name?: string; form?: string; os?: string; major?: number | null; mode?: string; pending?: number }) => sp`
        INSERT INTO devices (user_id, name, form_factor, os, os_major, app_mode, pending_count)
        VALUES (${user}, ${c.name ?? 'Tel'}, ${c.form ?? 'phone'}, ${c.os ?? 'android'}, ${c.major ?? null},
                ${c.mode ?? 'browser'}, ${c.pending ?? 0})`;
      await insert(tx, { major: 0 });
      await insert(tx, { major: 999, name: 'n'.repeat(40) });
      await violation(tx, CHECK, (sp) => insert(sp, { name: '' }));
      await violation(tx, CHECK, (sp) => insert(sp, { name: 'n'.repeat(41) }));
      await violation(tx, CHECK, (sp) => insert(sp, { form: 'watch' }));
      await violation(tx, CHECK, (sp) => insert(sp, { os: 'beos' }));
      await violation(tx, CHECK, (sp) => insert(sp, { mode: 'native' }));
      await violation(tx, CHECK, (sp) => insert(sp, { major: 1000 }));
      await violation(tx, CHECK, (sp) => insert(sp, { major: -1 }));
      await violation(tx, CHECK, (sp) => insert(sp, { pending: -1 }));
    });
  });

  it('workout_sets: rangos de position, reps, duration_s y distance_m', async () => {
    await withWorkoutExercise(async (tx, user, _workout, we) => {
      const insert = (sp: Tx, c: { position?: number; reps?: number; duration?: number; distance?: string }) => sp`
        INSERT INTO workout_sets (id, user_id, workout_exercise_id, position, reps, duration_s, distance_m, client_updated_at)
        VALUES (${randomUUID()}, ${user}, ${we}, ${c.position ?? 0}, ${c.reps ?? null}, ${c.duration ?? null}, ${c.distance ?? null}, now())`;
      await insert(tx, { position: 99, reps: 1000, duration: 86400, distance: '1000000' });
      await insert(tx, { position: 0, reps: 0, duration: 0, distance: '0' });
      await violation(tx, CHECK, (sp) => insert(sp, { position: 100 }));
      await violation(tx, CHECK, (sp) => insert(sp, { position: -1 }));
      await violation(tx, CHECK, (sp) => insert(sp, { reps: 1001 }));
      await violation(tx, CHECK, (sp) => insert(sp, { reps: -1 }));
      await violation(tx, CHECK, (sp) => insert(sp, { duration: 86401 }));
      await violation(tx, CHECK, (sp) => insert(sp, { duration: -1 }));
      await violation(tx, CHECK, (sp) => insert(sp, { distance: '1000000.01' }));
      await violation(tx, CHECK, (sp) => insert(sp, { distance: '-0.01' }));
    });
  });

  it('workout_exercises: rangos de position y rest_s', async () => {
    await withWorkoutExercise(async (tx, user, workout) => {
      const insert = (sp: Tx, c: { position?: number; rest?: number }) => sp`
        INSERT INTO workout_exercises
          (id, user_id, workout_id, position, exercise_id, exercise_source, exercise_name, tracking_type, rest_s, client_updated_at)
        VALUES (${randomUUID()}, ${user}, ${workout}, ${c.position ?? 0}, ${randomUUID()}, 'custom', 'Remo', 'reps', ${c.rest ?? null}, now())`;
      await insert(tx, { position: 99, rest: 900 });
      await insert(tx, { position: 0, rest: 0 });
      await violation(tx, CHECK, (sp) => insert(sp, { position: 100 }));
      await violation(tx, CHECK, (sp) => insert(sp, { position: -1 }));
      await violation(tx, CHECK, (sp) => insert(sp, { rest: 901 }));
      await violation(tx, CHECK, (sp) => insert(sp, { rest: -1 }));
      await violation(tx, CHECK, (sp) => sp`
        INSERT INTO workout_exercises
          (id, user_id, workout_id, position, exercise_id, exercise_source, exercise_name, tracking_type, client_updated_at)
        VALUES (${randomUUID()}, ${user}, ${workout}, 0, ${randomUUID()}, 'otro', 'Remo', 'reps', now())`);
    });
  });

  it('applied_mutations: status valido y clave (user, mutation)', async () => {
    await inTx(async (tx) => {
      const user = await newUser(tx);
      const mutation = randomUUID();
      const insert = (sp: Tx, id: string, status: string) => sp`
        INSERT INTO applied_mutations (user_id, mutation_id, status) VALUES (${user}, ${id}, ${status})`;
      await insert(tx, mutation, 'applied');
      await insert(tx, randomUUID(), 'stale');
      await insert(tx, randomUUID(), 'rejected');
      await violation(tx, CHECK, (sp) => insert(sp, randomUUID(), 'pending'));
      await violation(tx, UNIQUE, (sp) => insert(sp, mutation, 'applied'));
    });
  });

  it('share_events: event y category validos', async () => {
    await inTx(async (tx) => {
      const user = await newUser(tx);
      const insert = (sp: Tx, event: string, category: string | null) => sp`
        INSERT INTO share_events (user_id, event, category) VALUES (${user}, ${event}, ${category})`;
      await insert(tx, 'grant_added', 'records');
      await insert(tx, 'connection_ended', null);
      await violation(tx, CHECK, (sp) => insert(sp, 'connection_deleted', null));
      await violation(tx, CHECK, (sp) => insert(sp, 'grant_added', 'workouts'));
    });
  });
});

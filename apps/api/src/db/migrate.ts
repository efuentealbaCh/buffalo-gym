import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { pino } from 'pino';
import { loadEnv } from '../config/env.ts';
import { createDb, describeDatabaseTarget, type Sql } from './client.ts';

/**
 * Runner de migraciones. Solo avanza: las migraciones solo agregan cambios y no hay "down".
 *
 * - Archivos `migrations/NNNN_nombre.sql`, numerados desde 0001 sin huecos.
 * - Todo lo pendiente corre en UNA transaccion que parte tomando un candado advisory
 *   transaccional (AQ-07): dos instancias arrancando a la vez se serializan, la segunda
 *   encuentra todo aplicado y no hace nada. Si algo falla, no queda nada a medias.
 * - Una migracion ya aplicada no se edita: se compara su checksum (SHA-256) y, si cambio,
 *   el runner se detiene.
 * - Por ir en una transaccion, una migracion no puede usar `CREATE INDEX CONCURRENTLY`;
 *   si una futura lo necesita, hay que revisar este runner antes.
 */

// OJO (paso 19, devops): `tsc` no copia los `.sql` a `dist/`. Para `migrate && start` en produccion
// hay que copiar `src/db/migrations` a `dist/db/migrations` en el build.
const MIGRATIONS_DIR = fileURLToPath(new URL('./migrations/', import.meta.url));
const FILE_PATTERN = /^(\d{4})_([a-z0-9_]+)\.sql$/;
/** Nombre del candado advisory; las pruebas lo usan para comprobar que el runner lo toma. */
export const MIGRATION_LOCK_NAME = 'buffalo-gym:migrations';
const DEFAULT_LOCK_TIMEOUT_MS = 60_000;

export interface MigrationFile {
  version: string;
  name: string;
  sql: string;
  checksum: string;
}

export interface MigrateOptions {
  /** Carpeta con los `.sql`. Por defecto `src/db/migrations`. */
  dir?: string;
  /** Espera maxima por el candado (y por otros bloqueos) antes de fallar. */
  lockTimeoutMs?: number;
}

export interface MigrateResult {
  /** Versiones aplicadas en esta corrida, en orden. */
  applied: string[];
  /** Cantidad de migraciones que ya estaban aplicadas. */
  alreadyApplied: number;
}

/** Lee y valida las migraciones del disco, ordenadas por version. */
export function loadMigrations(dir: string = MIGRATIONS_DIR): MigrationFile[] {
  const names = readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();
  const migrations = names.map((file): MigrationFile => {
    const match = FILE_PATTERN.exec(file);
    if (!match) throw new Error(`Nombre de migracion invalido: ${file} (esperado NNNN_nombre.sql)`);
    // Se normaliza el fin de linea: un checkout con CRLF (Windows) no debe cambiar el checksum.
    const sql = readFileSync(`${dir}/${file}`, 'utf8').replace(/\r\n/g, '\n');
    return {
      version: match[1] as string,
      name: match[2] as string,
      sql,
      checksum: createHash('sha256').update(sql).digest('hex'),
    };
  });
  migrations.forEach((m, i) => {
    const expected = String(i + 1).padStart(4, '0');
    if (m.version !== expected) {
      throw new Error(`Las migraciones deben ser consecutivas: se esperaba ${expected} y esta ${m.version}`);
    }
  });
  return migrations;
}

export async function migrate(sql: Sql, options: MigrateOptions = {}): Promise<MigrateResult> {
  const migrations = loadMigrations(options.dir);
  const lockTimeoutMs = options.lockTimeoutMs ?? DEFAULT_LOCK_TIMEOUT_MS;
  if (!Number.isInteger(lockTimeoutMs) || lockTimeoutMs <= 0) {
    throw new Error(`lockTimeoutMs debe ser un entero positivo (recibido: ${lockTimeoutMs})`);
  }

  const result = await sql.begin(async (tx): Promise<MigrateResult> => {
    await tx.unsafe(`SET LOCAL lock_timeout = ${lockTimeoutMs}`);
    await tx`SELECT pg_advisory_xact_lock(hashtextextended(${MIGRATION_LOCK_NAME}, 0))`;

    await tx`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version    text PRIMARY KEY CHECK (version ~ '^[0-9]{4}$'),
        name       text NOT NULL,
        checksum   text NOT NULL,
        applied_at timestamptz NOT NULL DEFAULT now()
      )`;

    const rows = await tx<{ version: string; checksum: string }[]>`
      SELECT version, checksum FROM schema_migrations ORDER BY version`;
    const applied = new Map(rows.map((r) => [r.version, r.checksum]));

    for (const version of applied.keys()) {
      if (!migrations.some((m) => m.version === version)) {
        throw new Error(`La base tiene la migracion ${version}, que no existe en el codigo`);
      }
    }
    for (const m of migrations) {
      const checksum = applied.get(m.version);
      if (checksum !== undefined && checksum !== m.checksum) {
        throw new Error(`La migracion ${m.version}_${m.name} cambio despues de aplicarse; crea una nueva en vez de editarla`);
      }
    }

    const done: string[] = [];
    for (const m of migrations) {
      if (applied.has(m.version)) continue;
      await tx.unsafe(m.sql).simple();
      await tx`INSERT INTO schema_migrations (version, name, checksum) VALUES (${m.version}, ${m.name}, ${m.checksum})`;
      done.push(m.version);
    }
    return { applied: done, alreadyApplied: applied.size };
  });

  return result;
}

async function main(): Promise<void> {
  const env = loadEnv();
  const logger = pino({ level: env.LOG_LEVEL });
  if (!env.DATABASE_URL) throw new Error('Falta DATABASE_URL');

  logger.info({ target: describeDatabaseTarget(env.DATABASE_URL) }, 'migrating');
  const sql = createDb(env.DATABASE_URL, { max: 1 });
  try {
    const { applied, alreadyApplied } = await migrate(sql);
    logger.info({ applied, alreadyApplied }, applied.length > 0 ? 'migrations applied' : 'nothing to migrate');
  } finally {
    await sql.end({ timeout: 5 });
  }
}

if (import.meta.main) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}

import postgres from 'postgres';
import { pino, type Logger } from 'pino';
import { buildAppConfig, loadEnv } from '../config/env.ts';
import { createDb, describeDatabaseTarget, type Sql } from '../db/client.ts';
import { seedDemo } from './apply.ts';
import { assertSeedAllowed, SeedError } from './guard.ts';

/**
 * `pnpm seed:demo`: cuentas demo con ~16 semanas de entrenamientos para probar la app con datos creibles.
 * Solo para una base local de desarrollo (se niega con NODE_ENV=production o con un host remoto) y nunca toca
 * al dueño ni a cuentas reales. La clave de las cuentas sale de SEED_DEMO_PASSWORD; no se imprime en ningun lado.
 */
export interface CliIo {
  stdout: (text: string) => void;
  stderr: (text: string) => void;
}

export interface CliDeps {
  io: CliIo;
  env: NodeJS.ProcessEnv;
  openDb?: (databaseUrl: string) => Sql;
  /** Las pruebas comparten su conexion: no se cierra al terminar. */
  keepOpen?: boolean;
  now?: () => Date;
  logger?: Logger;
}

const USAGE = 'Uso: pnpm seed:demo\n';

/** Describe un fallo inesperado sin su mensaje: el de Postgres puede traer valores de filas. */
function describeUnexpected(error: unknown): string {
  if (error instanceof postgres.PostgresError) return `${error.name} ${error.code}`;
  return error instanceof Error ? error.name : 'desconocido';
}

/** Ejecuta el seed y devuelve el codigo de salida (0 ok, 1 negativa o fallo, 2 uso). */
export async function run(argv: string[], deps: CliDeps): Promise<number> {
  const { io, env } = deps;
  const args = argv[0] === '--' ? argv.slice(1) : argv;
  if (args.length > 0) {
    io.stderr(USAGE);
    return 2;
  }

  let target: { databaseUrl: string; password: string };
  try {
    target = assertSeedAllowed(env);
  } catch (error) {
    io.stderr(`${error instanceof SeedError ? error.message : 'No se pudo validar el entorno.'}\n`);
    return 1;
  }

  let config;
  try {
    config = buildAppConfig(loadEnv(env));
  } catch {
    io.stderr('El entorno no es válido: revisa las variables de tu archivo .env contra .env.example.\n');
    return 1;
  }

  const sql = (deps.openDb ?? ((url) => createDb(url, { max: 3 })))(target.databaseUrl);
  try {
    const summary = await seedDemo(
      { sql, config, now: deps.now ?? (() => new Date()), logger: deps.logger ?? pino({ level: 'silent' }) },
      { password: target.password },
    );
    const list = (names: string[]) => (names.length > 0 ? names.join(', ') : 'ninguna');
    io.stdout(
      [
        `Demo lista en ${describeDatabaseTarget(target.databaseUrl)}.`,
        `Cuentas creadas: ${list(summary.users.created)}. Ya existían: ${list(summary.users.existing)}.`,
        `Datos: ${summary.mutations.applied} cambios aplicados, ${summary.mutations.duplicate + summary.mutations.stale} ya estaban.`,
        `Conexión demo.ana y demo.bruno: ${summary.connection === 'created' ? 'creada' : 'ya existía'}.`,
        'Ingresa con cualquiera de las cuentas y la contraseña de SEED_DEMO_PASSWORD.',
        '',
      ].join('\n'),
    );
    return 0;
  } catch (error) {
    io.stderr(error instanceof SeedError ? `${error.message}\n` : `Falló el seed (${describeUnexpected(error)}). Revisa que la base esté migrada y responda.\n`);
    return 1;
  } finally {
    if (!deps.keepOpen) await sql.end({ timeout: 5 });
  }
}

if (import.meta.main) {
  const code = await run(process.argv.slice(2), {
    io: {
      stdout: (text) => void process.stdout.write(text),
      stderr: (text) => void process.stderr.write(text),
    },
    env: process.env,
    logger: pino({ level: 'warn' }),
  });
  process.exit(code);
}

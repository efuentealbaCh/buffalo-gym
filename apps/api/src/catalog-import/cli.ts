import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import { pino } from 'pino';
import { loadEnv } from '../config/env.ts';
import { createDb, describeDatabaseTarget } from '../db/client.ts';
import { importCatalog } from './core/apply.ts';
import { runCheck, type CheckResult } from './core/pipeline.ts';
import { formatConsole } from './core/report.ts';
import { CatalogFileError } from './core/types.ts';
import { SOURCES } from './sources/index.ts';
import { formatDbValidation, validateCatalogInDb } from './validate-db.ts';

/**
 * CLI del catalogo (ADR 0007):
 *   check    [--source own]               lee, mapea y valida sin base; codigo 1 si algo se rechaza o falla una regla CAT
 *   import   [--source own] [--dry-run]   aplica sobre la base (idempotente) y deja el informe en data/reports/
 *   validate                              mide las reglas CAT sobre la base
 */
const REPO_ROOT = fileURLToPath(new URL('../../../../', import.meta.url));
const USAGE = 'Uso: catalog <check|import|validate> [--source own] [--dry-run]';

async function check(sourceId: string): Promise<CheckResult> {
  const config = SOURCES[sourceId];
  if (!config) throw new CatalogFileError(`Fuente desconocida "${sourceId}". Disponibles: ${Object.keys(SOURCES).join(', ')}`);
  return runCheck({
    adapter: config.adapter,
    sourcePath: resolve(REPO_ROOT, config.sourcePath),
    overridesPath: resolve(REPO_ROOT, config.overridesPath),
    techniquePath: resolve(REPO_ROOT, config.techniquePath),
    replacementsPath: resolve(REPO_ROOT, config.replacementsPath),
    repoRoot: REPO_ROOT,
  });
}

async function main(argv: string[]): Promise<number> {
  const args = argv[0] === '--' ? argv.slice(1) : argv;
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: { source: { type: 'string', default: 'own' }, 'dry-run': { type: 'boolean', default: false } },
  });
  const command = positionals.find((p) => p !== '--');
  const sourceId = values.source ?? 'own';

  if (command === 'check') {
    const result = await check(sourceId);
    console.log(formatConsole(result, null));
    return result.ok ? 0 : 1;
  }

  if (command === 'import' || command === 'validate') {
    const env = loadEnv();
    if (!env.DATABASE_URL) throw new CatalogFileError('Falta DATABASE_URL (ver .env.example)');
    const logger = pino({ level: env.LOG_LEVEL });
    logger.info({ target: describeDatabaseTarget(env.DATABASE_URL) }, `catalog ${command}`);
    const sql = createDb(env.DATABASE_URL, { max: 2 });
    try {
      if (command === 'validate') {
        const validation = await validateCatalogInDb(sql);
        console.log(formatDbValidation(validation));
        return validation.ok ? 0 : 1;
      }
      const config = SOURCES[sourceId];
      const result = await check(sourceId);
      if (!config) throw new CatalogFileError(`Fuente desconocida "${sourceId}"`);
      const outcome = await importCatalog(sql, config.adapter, result, { dryRun: values['dry-run'] === true });
      console.log(formatConsole(result, outcome.summary));
      const dir = join(REPO_ROOT, 'data', 'reports');
      mkdirSync(dir, { recursive: true });
      const file = join(dir, `${new Date().toISOString().slice(0, 10)}-${sourceId}.json`);
      writeFileSync(file, `${JSON.stringify(outcome.report, null, 2)}\n`);
      console.log(`Informe: data/reports/${file.split('/').pop()}`);
      return result.ok ? 0 : 1;
    } finally {
      await sql.end({ timeout: 5 });
    }
  }

  console.error(USAGE);
  return 2;
}

if (import.meta.main) {
  main(process.argv.slice(2)).then(
    (code) => process.exit(code),
    (error: unknown) => {
      // Sin trazas ni detalles internos: el mensaje de un CatalogFileError ya es claro.
      console.error(error instanceof CatalogFileError ? error.message : `Error inesperado: ${error instanceof Error ? error.message : String(error)}`);
      process.exit(1);
    },
  );
}

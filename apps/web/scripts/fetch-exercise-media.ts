/**
 * Medios de «Ver ejecución» (ADR 0015, D2). Node 24, sin dependencias nuevas.
 *
 *   node apps/web/scripts/fetch-exercise-media.ts                  descarga lo activo (con red)
 *   node apps/web/scripts/fetch-exercise-media.ts --check          valida sin red (CI)
 *   node apps/web/scripts/fetch-exercise-media.ts --check-files    valida y exige que lo activo exista en public/exercise-media (build de entrega)
 *   node apps/web/scripts/fetch-exercise-media.ts --build-manifest --approval-ref docs/legal/<dictamen>.md \
 *        --approved-at AAAA-MM-DD --reviewer "<nombre>"             genera el manifiesto activo con las poses
 *   node apps/web/scripts/fetch-exercise-media.ts --build-manifest --pending   regenera el manifiesto pendiente
 *
 * Opciones comunes: --manifest <ruta> (otro manifiesto), --out <carpeta> (destino de la descarga).
 */
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import { exerciseMediaManifestSchema, type ExerciseMediaManifest } from '@app/shared';
import {
  PENDING_REVIEWER,
  buildEverkineticManifest,
  checkManifest,
  checkMediaFiles,
  checkPairing,
  fetchMedia,
  pairingSchema,
  serializeManifest,
  type Approval,
} from './exercise-media-lib.ts';

const ROOT = fileURLToPath(new URL('../../..', import.meta.url));
const MEDIA_DIR = join(ROOT, 'apps/web/src/assets/exercise-media');
const DEFAULT_MANIFEST = join(MEDIA_DIR, 'exercise-media.manifest.json');
const PENDING_MANIFEST = join(MEDIA_DIR, 'exercise-media.manifest.pending.json');
const PAIRING = join(MEDIA_DIR, 'everkinetic-pairing.json');
const DEFAULT_OUT = join(ROOT, 'apps/web/public/exercise-media');
const PENDING_APPROVAL: Approval = { ref: 'docs/legal/ejecucion.md', approvedAt: '1970-01-01', humanReviewer: PENDING_REVIEWER };

const readText = (path: string) => readFileSync(path, 'utf8');
const fail = (lines: string[]): never => {
  for (const l of lines) console.error(`ERROR: ${l}`);
  process.exit(1);
};

function writeAtomic(path: string, text: string): void {
  const tmp = `${path}.${process.pid}.tmp`;
  writeFileSync(tmp, text);
  renameSync(tmp, path);
}

function runCheck(manifestPath: string): ExerciseMediaManifest | undefined {
  const result = checkManifest({
    manifestText: readText(manifestPath),
    catalogCsv: readText(join(ROOT, 'catalog/own/nombres-ejercicios.csv')),
    techniqueCsv: readText(join(ROOT, 'catalog/own/tecnica.csv')),
    coreMarkdown: existsSync(join(ROOT, 'docs/requisitos/ficha-visual-ejercicios.md'))
      ? readText(join(ROOT, 'docs/requisitos/ficha-visual-ejercicios.md'))
      : undefined,
    fileExists: (rel) => existsSync(join(ROOT, rel)),
  });
  const errors = [...result.errors];
  if (existsSync(PAIRING)) {
    try {
      const pairing = pairingSchema.parse(JSON.parse(readText(PAIRING)));
      errors.push(...checkPairing(pairing, readText(join(ROOT, 'catalog/own/nombres-ejercicios.csv'))));
    } catch (err) {
      errors.push(`Emparejamiento de poses inválido: ${(err as Error).message}`);
    }
  }
  if (errors.length > 0) fail(errors);
  console.log(result.line);
  return exerciseMediaManifestSchema.parse(JSON.parse(readText(manifestPath)));
}

async function main(): Promise<void> {
  // pnpm forwards a literal `--` (`pnpm media:fetch -- --check`); drop it.
  const args = process.argv.slice(2).filter((arg) => arg !== '--');
  const { values } = parseArgs({
    args,
    options: {
      check: { type: 'boolean', default: false },
      'check-files': { type: 'boolean', default: false },
      'build-manifest': { type: 'boolean', default: false },
      pending: { type: 'boolean', default: false },
      manifest: { type: 'string' },
      out: { type: 'string' },
      'approval-ref': { type: 'string' },
      'approved-at': { type: 'string' },
      reviewer: { type: 'string' },
    },
    strict: true,
  });
  const manifestPath = values.manifest ?? DEFAULT_MANIFEST;

  if (values['build-manifest']) {
    const pairing = pairingSchema.parse(JSON.parse(readText(PAIRING)));
    const target = values.manifest ?? (values.pending ? PENDING_MANIFEST : DEFAULT_MANIFEST);
    let approval: Approval;
    if (values.pending) approval = PENDING_APPROVAL;
    else if (values['approval-ref'] && values['approved-at'] && values.reviewer) {
      approval = { ref: values['approval-ref'], approvedAt: values['approved-at'], humanReviewer: values.reviewer };
    } else return fail(['--build-manifest exige --approval-ref, --approved-at y --reviewer (aprobación humana real del dictamen, PC-4), o --pending']);
    const base = values.pending || !existsSync(target) ? undefined : exerciseMediaManifestSchema.parse(JSON.parse(readText(target)));
    let manifest: ExerciseMediaManifest;
    try {
      manifest = buildEverkineticManifest(pairing, approval, base, { allowPending: values.pending });
    } catch (err) {
      return fail([(err as Error).message]);
    }
    const text = serializeManifest(manifest);
    if (!values.pending) {
      // No se escribe un manifiesto activo que no pase --check.
      const result = checkManifest({
        manifestText: text,
        catalogCsv: readText(join(ROOT, 'catalog/own/nombres-ejercicios.csv')),
        techniqueCsv: readText(join(ROOT, 'catalog/own/tecnica.csv')),
        coreMarkdown: readText(join(ROOT, 'docs/requisitos/ficha-visual-ejercicios.md')),
        fileExists: (rel) => existsSync(join(ROOT, rel)),
      });
      if (result.errors.length > 0) return fail(result.errors);
      console.log(result.line);
    }
    writeAtomic(target, text);
    console.log(`Manifiesto escrito en ${target}`);
    return;
  }

  if (values.check || values['check-files']) {
    const manifest = runCheck(manifestPath) as ExerciseMediaManifest;
    if (values['check-files']) {
      const dir = values.out ?? DEFAULT_OUT;
      const missing = checkMediaFiles(manifest, dir);
      if (missing.length > 0) fail(missing);
      console.log(`archivos activos presentes en ${dir}`);
    }
    return;
  }

  // Descarga: primero la validación sin red; ningún archivo se pide si el manifiesto no pasa.
  const manifest = runCheck(manifestPath) as ExerciseMediaManifest;
  const outDir = values.out ?? DEFAULT_OUT;
  const result = await fetchMedia({ manifest, outDir });
  console.log(`descargados ${result.downloaded} | ya presentes ${result.kept} | borrados ${result.removed.length} | ajenos intactos ${result.skipped.length} | destino ${outDir}`);
  if (result.errors.length > 0) fail(result.errors);
}

if (import.meta.main) {
  main().catch((err: unknown) => fail([(err as Error).message]));
}

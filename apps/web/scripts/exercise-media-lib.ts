/**
 * Lógica del script de medios de ejecución (ADR 0015, D2): validación sin red (`--check`),
 * descarga verificada desde un commit fijo y generación del manifiesto desde la tabla de poses.
 * Node 24 sin dependencias nuevas; solo `@app/shared` (esquema y reglas R1 a R10) y `zod`.
 */
import { createHash, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, lstatSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { basename, join, resolve } from 'node:path';
import { z } from 'zod';
import {
  MEDIA_FILE_PATTERN,
  MEDIA_LIMITS,
  activeMediaFiles,
  exerciseMediaManifestSchema,
  isDemoEligible,
  mapCsvBodyPart,
  mapCsvMuscle,
  mediaCreditSchema,
  mediaSourceSchema,
  type ExerciseMediaManifest,
  type MediaFile,
} from '@app/shared';

export const ALLOWED_HOST = 'raw.githubusercontent.com';
export const FETCH_TIMEOUT_MS = 30_000;
export const LICENSE_FILE_MAX_BYTES = 1_000_000;
export const LICENSES_FILE = 'LICENSES.txt';
export const OUT_DIR_NAME = 'exercise-media';
export const PENDING_REVIEWER = 'PENDIENTE';
const SOURCE_ID = 'everkinetic';

// --- CSV (punto y coma, comillas opcionales) ---

/** Parser mínimo de CSV con `;` y campos entre comillas dobles. Devuelve las filas sin la cabecera vacía. */
export function parseCsv(text: string, delimiter = ';'): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  const src = text.replace(/^﻿/u, '');
  for (let i = 0; i < src.length; i += 1) {
    const ch = src[i] as string;
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i += 1;
        } else quoted = false;
      } else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delimiter) {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i += 1;
      row.push(field);
      field = '';
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
    } else field += ch;
  }
  row.push(field);
  if (row.some((c) => c !== '')) rows.push(row);
  return rows;
}

interface CatalogRow {
  nameEn: string;
  eligible: boolean;
}

/** `nombre_en` → elegibilidad. Una fila sin mapeo de taxonomía no es elegible (el valor del CSV es inválido). */
export function loadCatalog(csv: string): Map<string, CatalogRow> {
  const [header, ...rows] = parseCsv(csv);
  const col = (name: string) => (header ?? []).indexOf(name);
  const iEn = col('nombre_en');
  const iBody = col('parte_cuerpo');
  const iMuscle = col('musculo_principal');
  const out = new Map<string, CatalogRow>();
  for (const r of rows) {
    const nameEn = (r[iEn] ?? '').trim();
    if (!nameEn) continue;
    const bodyPart = mapCsvBodyPart(r[iBody] ?? '');
    const primaryMuscle = mapCsvMuscle(r[iMuscle] ?? '');
    out.set(nameEn, { nameEn, eligible: bodyPart !== undefined && primaryMuscle !== undefined && isDemoEligible({ bodyPart, primaryMuscle, nameEn }) });
  }
  return out;
}

/** Ejercicios con consejos publicados (`revisado=si`) en `tecnica.csv`. */
export function publishedTips(csv: string): Set<string> {
  const [header, ...rows] = parseCsv(csv);
  const iEn = (header ?? []).indexOf('nombre_en');
  const iRev = (header ?? []).indexOf('revisado');
  const out = new Set<string>();
  for (const r of rows) if ((r[iRev] ?? '').trim().toLowerCase() === 'si' && r[iEn]) out.add((r[iEn] as string).trim());
  return out;
}

/** Nombres de la lista núcleo (anexo de los requisitos de la ficha visual): segunda columna de la tabla. */
export function coreNames(markdown: string | undefined): string[] {
  if (!markdown) return [];
  const start = markdown.search(/^## Anexo: Lista núcleo/mu);
  if (start < 0) return [];
  const rest = markdown.slice(start).split('\n').slice(1);
  const names: string[] = [];
  for (const line of rest) {
    if (/^## /u.test(line)) break;
    const m = /^\|\s*\d+\s*\|\s*([^|]+?)\s*\|/u.exec(line);
    if (m?.[1]) names.push(m[1]);
  }
  return names;
}

// --- --check ---

export interface CheckInput {
  manifestText: string;
  catalogCsv: string;
  techniqueCsv: string;
  coreMarkdown?: string | undefined;
  fileExists: (repoRelativePath: string) => boolean;
}

export interface CheckResult {
  errors: string[];
  line: string;
}

const MB = 1_000_000;

export function checkManifest(input: CheckInput): CheckResult {
  const errors: string[] = [];
  const catalog = loadCatalog(input.catalogCsv);
  const eligible = [...catalog.values()].filter((r) => r.eligible);
  const core = coreNames(input.coreMarkdown).filter((n) => catalog.get(n)?.eligible);

  let manifest: ExerciseMediaManifest | undefined;
  const size = Buffer.byteLength(input.manifestText);
  if (size > MEDIA_LIMITS.manifestMaxBytes) {
    errors.push(`El manifiesto pesa ${size} bytes y el máximo es manifestMaxBytes = ${MEDIA_LIMITS.manifestMaxBytes}`);
  }
  let json: unknown;
  try {
    json = JSON.parse(input.manifestText);
  } catch (err) {
    errors.push(`El manifiesto no es JSON válido: ${(err as Error).message}`);
  }
  if (json !== undefined) {
    const parsed = exerciseMediaManifestSchema.safeParse(json);
    if (parsed.success) manifest = parsed.data;
    else for (const issue of parsed.error.issues) errors.push(`Esquema: ${issue.path.join('.') || '(raíz)'}: ${issue.message}`);
  }

  if (manifest) {
    const tips = publishedTips(input.techniqueCsv);
    for (const source of manifest.sources) {
      const a = source.legalApproval;
      if (a.humanReviewer.trim().toLowerCase() === PENDING_REVIEWER.toLowerCase()) {
        errors.push(`Fuente ${source.id}: legalApproval.humanReviewer está pendiente: falta la revisión humana del dictamen (PC-4)`);
      }
      if (!input.fileExists(a.ref)) errors.push(`Fuente ${source.id}: legalApproval.ref no existe en el repositorio: ${a.ref}`);
    }
    for (const item of manifest.items) {
      if (item.status !== 'active') continue;
      const row = catalog.get(item.nameEn);
      if (!row) errors.push(`${item.nameEn}: no existe en el catálogo (catalog/own/nombres-ejercicios.csv)`);
      else if (!row.eligible) errors.push(`${item.nameEn}: no es elegible para demostración (cardio, movilidad o estiramiento)`);
      if (item.files.some((f) => f.role === 'clip') && !tips.has(item.nameEn)) {
        errors.push(`${item.nameEn}: un ejercicio con clip exige consejos publicados (tecnica.csv con revisado=si)`);
      }
    }
  }

  const active = manifest?.items.filter((i) => i.status === 'active') ?? [];
  const bytes = active.flatMap((i) => i.files).reduce((sum, f) => sum + f.bytes, 0);
  const withDemo = new Set(active.map((i) => i.nameEn));
  const line = [
    `elegibles ${eligible.length}`,
    `con poses ${active.length}`,
    `con clip ${active.filter((i) => i.files.some((f) => f.role === 'clip')).length} (≤ ${MEDIA_LIMITS.maxActiveClips})`,
    `núcleo elegible con demostración ${core.filter((n) => withDemo.has(n)).length}/${core.length}`,
    `biblioteca ${(bytes / MB).toFixed(1)} MB de ${MEDIA_LIMITS.libraryMaxBytes / MB}`,
  ].join(' | ');
  return { errors, line };
}

// --- Tabla de emparejamiento de poses (Everkinetic) ---

const sha256Schema = z.string().regex(/^[a-f0-9]{64}$/u);
const poseSchema = z.object({
  upstreamPath: z.string().regex(/^dist\/png\/[0-9]{4}-(?:relaxation|tension)\.png$/u),
  bytes: z.number().int().positive().max(MEDIA_LIMITS.imageMaxBytes),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  sha256: sha256Schema,
});

export const pairingSchema = z.object({
  schemaVersion: z.literal(1),
  source: mediaSourceSchema.omit({ legalApproval: true }),
  credit: mediaCreditSchema,
  entries: z.array(
    z.object({
      nameEn: z.string().min(1).max(80),
      confidence: z.enum(['exact', 'close']),
      upstreamId: z.string().regex(/^[0-9]{4}$/u),
      upstreamTitle: z.string().min(1),
      pose1: poseSchema,
      pose2: poseSchema,
    }),
  ),
});
export type Pairing = z.infer<typeof pairingSchema>;

export function checkPairing(pairing: Pairing, catalogCsv: string): string[] {
  const errors: string[] = [];
  const parsed = pairingSchema.safeParse(pairing);
  if (!parsed.success) return parsed.error.issues.map((i) => `Emparejamiento: ${i.path.join('.')}: ${i.message}`);
  const catalog = loadCatalog(catalogCsv);
  if (parsed.data.credit.changes !== 'Sin cambios') {
    errors.push('Emparejamiento: credit.changes debe ser «Sin cambios» (docs/ux/textos/ejecucion.md); la alternancia ya la dice el texto del crédito');
  }
  const names = new Set<string>();
  const ids = new Set<string>();
  for (const e of parsed.data.entries) {
    const row = catalog.get(e.nameEn);
    if (!row) errors.push(`Emparejamiento: ${e.nameEn} no existe en el catálogo`);
    else if (!row.eligible) errors.push(`Emparejamiento: ${e.nameEn} no es elegible para demostración`);
    if (names.has(e.nameEn)) errors.push(`Emparejamiento: nameEn duplicado: ${e.nameEn}`);
    if (ids.has(e.upstreamId)) errors.push(`Emparejamiento: id upstream duplicado (dos ejercicios con la misma pose): ${e.upstreamId}`);
    names.add(e.nameEn);
    ids.add(e.upstreamId);
    if (e.pose1.upstreamPath !== `dist/png/${e.upstreamId}-relaxation.png` || e.pose2.upstreamPath !== `dist/png/${e.upstreamId}-tension.png`) {
      errors.push(`Emparejamiento: ${e.nameEn}: las rutas no corresponden al id ${e.upstreamId}`);
    }
  }
  return errors;
}

export function slugify(nameEn: string): string {
  return nameEn
    .toLowerCase()
    .replace(/['’]/gu, '')
    .replace(/[^a-z0-9]+/gu, '-')
    .replace(/^-+|-+$/gu, '')
    .slice(0, 80);
}

export interface Approval {
  ref: string;
  approvedAt: string;
  humanReviewer: string;
}

/**
 * Manifiesto con las poses de Everkinetic. Exige una aprobación humana real (PC-4) salvo `allowPending`,
 * que solo sirve para generar el manifiesto pendiente de ejemplo. Conserva lo que no es de Everkinetic.
 */
export function buildEverkineticManifest(
  pairing: Pairing,
  approval: Approval,
  base: ExerciseMediaManifest = { schemaVersion: 1, sources: [], credits: [], items: [] },
  options: { allowPending?: boolean } = {},
): ExerciseMediaManifest {
  const reviewer = approval.humanReviewer.trim();
  const pending = reviewer.toLowerCase() === PENDING_REVIEWER.toLowerCase();
  if (!reviewer || (pending && !options.allowPending)) {
    throw new Error('Falta la aprobación humana: humanReviewer vacío o pendiente (PC-4)');
  }
  if (!/^docs\/legal\/[^/]+\.md$/u.test(approval.ref) || !z.iso.date().safeParse(approval.approvedAt).success) {
    throw new Error('Aprobación inválida: ref debe ser docs/legal/<archivo>.md y approvedAt una fecha AAAA-MM-DD');
  }
  const toFile = (slug: string, role: 'pose1' | 'pose2', p: z.infer<typeof poseSchema>): MediaFile => ({
    role,
    upstreamPath: p.upstreamPath,
    file: `${slug}-${role}.${p.sha256.slice(0, 12)}.png`,
    mime: 'image/png',
    sha256: p.sha256,
    bytes: p.bytes,
    width: p.width,
    height: p.height,
  });
  const items = pairing.entries
    .map((e) => ({
      nameEn: e.nameEn,
      sourceId: pairing.source.id,
      creditId: pairing.credit.id,
      files: [toFile(slugify(e.nameEn), 'pose1', e.pose1), toFile(slugify(e.nameEn), 'pose2', e.pose2)],
      status: 'active' as const,
    }))
    .sort((a, b) => a.nameEn.localeCompare(b.nameEn, 'en'));
  return {
    schemaVersion: 1,
    sources: [
      ...base.sources.filter((s) => s.id !== pairing.source.id),
      { ...pairing.source, legalApproval: { ref: approval.ref, approvedAt: approval.approvedAt, humanReviewer: reviewer } },
    ],
    credits: [...base.credits.filter((c) => c.id !== pairing.credit.id), pairing.credit],
    items: [...base.items.filter((i) => i.sourceId !== pairing.source.id), ...items],
  };
}

/** JSON estable para el manifiesto: un archivo por línea (revisable en diff y por debajo de manifestMaxBytes). */
export function serializeManifest(m: ExerciseMediaManifest): string {
  const line = (v: unknown) => JSON.stringify(v);
  const items = m.items.map(
    (i) =>
      `    {\n      "nameEn": ${line(i.nameEn)}, "sourceId": ${line(i.sourceId)}, "creditId": ${line(i.creditId)}, "status": ${line(i.status)}` +
      (i.retiredReason ? `, "retiredReason": ${line(i.retiredReason)}` : '') +
      `,\n      "files": [\n${i.files.map((f) => `        ${line(f)}`).join(',\n')}\n      ]\n    }`,
  );
  const block = (name: string, rows: unknown[]) =>
    rows.length === 0 ? `  "${name}": []` : `  "${name}": [\n${rows.map((r) => `    ${line(r)}`).join(',\n')}\n  ]`;
  return [
    '{',
    '  "schemaVersion": 1,',
    `${block('sources', m.sources)},`,
    `${block('credits', m.credits)},`,
    items.length === 0 ? '  "items": []' : `  "items": [\n${items.join(',\n')}\n  ]`,
    '}',
    '',
  ].join('\n');
}

// --- Descarga ---

interface RepoRef {
  repoUrl: string;
  commit: string;
}

/** URL de raw.githubusercontent.com armada solo desde `repoUrl` y `commit`; nada más llega a `fetch`. */
export function rawUrl(source: RepoRef, upstreamPath: string): string {
  const m = /^https:\/\/github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/u.exec(source.repoUrl);
  if (!m) throw new Error(`repoUrl no es https://github.com/<owner>/<repo>: ${source.repoUrl}`);
  if (!/^[a-f0-9]{40}$/u.test(source.commit)) throw new Error('commit debe ser un sha de 40 caracteres');
  const segments = upstreamPath.split('/');
  if (upstreamPath === '' || upstreamPath.includes('\\') || /[?#]/u.test(upstreamPath) || segments.some((s) => s === '' || s === '.' || s === '..')) {
    throw new Error(`upstreamPath no permitido: ${JSON.stringify(upstreamPath)}`);
  }
  const url = new URL(`https://${ALLOWED_HOST}/${m[1]}/${m[2]}/${source.commit}/${segments.map(encodeURIComponent).join('/')}`);
  if (url.protocol !== 'https:' || url.host !== ALLOWED_HOST) throw new Error('host no permitido');
  return url.href;
}

class HttpError extends Error {
  status: number;
  constructor(status: number, url: string) {
    super(`HTTP ${status} en ${url}`);
    this.status = status;
  }
}
class LimitError extends Error {}

/** Lee el cuerpo y corta en cuanto pasa del límite. */
async function readLimited(res: Response, limit: number, label: string): Promise<Buffer> {
  const declared = Number(res.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > limit) {
    await res.body?.cancel();
    throw new LimitError(`${label}: Content-Length ${declared} pasa del límite de ${limit} bytes`);
  }
  const chunks: Uint8Array[] = [];
  let total = 0;
  if (res.body) {
    const reader = res.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.length;
      if (total > limit) {
        await reader.cancel();
        throw new LimitError(`${label}: el cuerpo pasa del límite de ${limit} bytes`);
      }
      chunks.push(value);
    }
  }
  return Buffer.concat(chunks);
}

const sha256Hex = (b: Uint8Array) => createHash('sha256').update(b).digest('hex');
const isTransient = (err: unknown) => (err instanceof HttpError ? err.status === 429 || err.status >= 500 : !(err instanceof LimitError) && err instanceof Error);

export interface FetchOptions {
  manifest: ExerciseMediaManifest;
  outDir: string;
  fetchFn?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  maxAttempts?: number;
  /** Tope de tiempo total por archivo, incluidos los reintentos. */
  totalTimeoutMs?: number;
}

export interface FetchResult {
  errors: string[];
  downloaded: number;
  kept: number;
  removed: string[];
  /** Entradas de la carpeta que no son de este script y se dejaron intactas. */
  skipped: string[];
}

export function licensesText(manifest: ExerciseMediaManifest): string {
  const lines = [
    'Estos medios NO están bajo Apache-2.0. Cada archivo conserva la licencia de su origen.',
    'Generado por apps/web/scripts/fetch-exercise-media.ts desde el manifiesto; no editar.',
    '',
  ];
  for (const item of manifest.items.filter((i) => i.status === 'active')) {
    const credit = manifest.credits.find((c) => c.id === item.creditId);
    const source = manifest.sources.find((s) => s.id === item.sourceId);
    if (!credit || !source) continue;
    for (const f of item.files) {
      lines.push(
        `${f.file} | ${item.nameEn} | ${credit.author}${credit.title ? ` | ${credit.title}` : ''} | ${credit.originUrl} | ${credit.licenseName}${credit.licenseUrl ? ` (${credit.licenseUrl})` : ''} | Cambios: ${credit.changes} | sha256 ${f.sha256} | consultado ${source.consultedAt}`,
      );
    }
  }
  return `${lines.join('\n')}\n`;
}

async function fetchVerified(
  url: string,
  limit: number,
  label: string,
  o: Required<Pick<FetchOptions, 'fetchFn' | 'sleep' | 'maxAttempts' | 'totalTimeoutMs'>>,
): Promise<Buffer> {
  const started = Date.now();
  for (let attempt = 1; ; attempt += 1) {
    try {
      const res = await o.fetchFn(url, { redirect: 'error', signal: AbortSignal.timeout(FETCH_TIMEOUT_MS), headers: { accept: '*/*' } });
      if (res.status !== 200) {
        await res.body?.cancel();
        throw new HttpError(res.status, url);
      }
      return await readLimited(res, limit, label);
    } catch (err) {
      const delay = Math.min(8_000, 500 * 2 ** (attempt - 1)) * (0.5 + Math.random() / 2); // exponencial con jitter
      if (!isTransient(err) || attempt >= o.maxAttempts || Date.now() - started + delay > o.totalTimeoutMs) throw err;
      await o.sleep(delay);
    }
  }
}

/** Descarga lo activo, comprueba bytes y sha256, escribe de forma atómica y borra lo que no está activo. */
/** Nombres que el script puede borrar: medios publicados, temporales de una descarga interrumpida y la licencia. */
export function isRemovableName(name: string): boolean {
  return MEDIA_FILE_PATTERN.test(name) || /^\..+\.tmp$/u.test(name) || name === LICENSES_FILE;
}

/** El destino debe llamarse `exercise-media`: así `--out` no puede apuntar a una carpeta cualquiera. */
export function outDirError(outDir: string): string | undefined {
  const abs = resolve(outDir);
  return basename(abs) === OUT_DIR_NAME ? undefined : `--out debe terminar en «${OUT_DIR_NAME}» y es «${abs}»; no se toca nada`;
}

/** S-01: cada archivo activo del manifiesto (y LICENSES.txt) debe existir como archivo en la carpeta publicada. */
export function checkMediaFiles(manifest: ExerciseMediaManifest, dir: string): string[] {
  const active = activeMediaFiles(manifest);
  if (active.size === 0) return [];
  const isFile = (name: string) => existsSync(join(dir, name)) && statSync(join(dir, name)).isFile();
  return [...active, LICENSES_FILE]
    .filter((name) => !isFile(name))
    .map((name) => `Falta ${name} en ${dir}: ejecuta \`pnpm media:fetch\` antes de publicar con el manifiesto activo`);
}

export async function fetchMedia(opts: FetchOptions): Promise<FetchResult> {
  const { manifest, outDir } = opts;
  const o = {
    fetchFn: opts.fetchFn ?? fetch,
    sleep: opts.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms))),
    maxAttempts: opts.maxAttempts ?? 3,
    totalTimeoutMs: opts.totalTimeoutMs ?? 120_000,
  };
  const result: FetchResult = { errors: [], downloaded: 0, kept: 0, removed: [], skipped: [] };
  const dirError = outDirError(outDir);
  if (dirError) {
    result.errors.push(dirError);
    return result;
  }
  const active = manifest.items.filter((i) => i.status === 'active');
  const used = new Set(active.map((i) => i.sourceId));
  const sources = new Map(manifest.sources.map((s) => [s.id, s]));

  // 1. Armar todas las URL antes de tocar la red o el disco.
  const jobs: { file: MediaFile; url: string; label: string }[] = [];
  const licenseJobs: { url: string; sha256: string; label: string }[] = [];
  for (const sourceId of used) {
    const source = sources.get(sourceId);
    if (!source) {
      result.errors.push(`La fuente ${sourceId} no existe`);
      continue;
    }
    try {
      for (const lf of source.licenseFiles) licenseJobs.push({ url: rawUrl(source, lf.path), sha256: lf.sha256, label: `${source.id}:${lf.path}` });
      for (const item of active.filter((i) => i.sourceId === sourceId)) {
        for (const file of item.files) jobs.push({ file, url: rawUrl(source, file.upstreamPath), label: `${item.nameEn} (${file.role})` });
      }
    } catch (err) {
      result.errors.push(`Fuente ${sourceId}: ${(err as Error).message}`);
    }
  }
  if (result.errors.length > 0) return result;

  mkdirSync(outDir, { recursive: true });

  // 2. Lo que no está activo se borra (incluye temporales de una descarga interrumpida).
  // Solo se borran archivos que este script pudo crear; lo ajeno se deja y se informa (S-03).
  const keep = new Set([...activeMediaFiles(manifest), LICENSES_FILE]);
  for (const name of readdirSync(outDir)) {
    if (keep.has(name)) continue;
    const path = join(outDir, name);
    if (isRemovableName(name) && lstatSync(path).isFile()) {
      rmSync(path, { force: true });
      result.removed.push(name);
    } else result.skipped.push(name);
  }

  // 3. Licencias de cada fuente.
  for (const lj of licenseJobs) {
    try {
      const bytes = await fetchVerified(lj.url, LICENSE_FILE_MAX_BYTES, lj.label, o);
      if (sha256Hex(bytes) !== lj.sha256) result.errors.push(`${lj.label}: el archivo de licencia no coincide con el sha256 del manifiesto`);
    } catch (err) {
      result.errors.push(`${lj.label}: ${(err as Error).message}`);
    }
  }

  // 4. Archivos, con un máximo de 4 en paralelo.
  const queue = [...jobs];
  const worker = async () => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      const { file, url, label } = job;
      const dest = join(outDir, file.file);
      try {
        if (existsSync(dest) && statSync(dest).size === file.bytes && sha256Hex(await readFile(dest)) === file.sha256) {
          result.kept += 1;
          continue;
        }
        const limit = file.role === 'clip' ? MEDIA_LIMITS.clipMaxBytes : MEDIA_LIMITS.imageMaxBytes;
        const bytes = await fetchVerified(url, limit, label, o);
        if (bytes.length !== file.bytes) throw new Error(`${label}: bytes ${bytes.length} y el manifiesto dice ${file.bytes}`);
        if (sha256Hex(bytes) !== file.sha256) throw new Error(`${label}: el sha256 no coincide con el manifiesto`);
        const tmp = join(outDir, `.${file.file}.${randomUUID()}.tmp`);
        try {
          writeFileSync(tmp, bytes, { flag: 'wx' });
          renameSync(tmp, dest);
        } finally {
          rmSync(tmp, { force: true });
        }
        result.downloaded += 1;
      } catch (err) {
        const message = (err as Error).message;
        result.errors.push(message.startsWith(label) ? message : `${label}: ${message}`);
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(4, jobs.length) }, worker));

  const tmpLicenses = join(outDir, `.${LICENSES_FILE}.${randomUUID()}.tmp`);
  try {
    writeFileSync(tmpLicenses, licensesText(manifest));
    renameSync(tmpLicenses, join(outDir, LICENSES_FILE));
  } finally {
    rmSync(tmpLicenses, { force: true });
  }
  return result;
}

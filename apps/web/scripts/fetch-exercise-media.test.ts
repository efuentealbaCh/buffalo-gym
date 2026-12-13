// Pruebas del script de medios (ADR 0015, D2) con el test runner de Node, sin red real:
// `node --test "apps/web/scripts/*.test.ts"`.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { EMPTY_MEDIA_MANIFEST, exerciseMediaManifestSchema, type ExerciseMediaManifest } from '@app/shared';
import {
  buildEverkineticManifest,
  checkManifest,
  checkMediaFiles,
  checkPairing,
  fetchMedia,
  rawUrl,
  slugify,
  type Pairing,
} from './exercise-media-lib.ts';

const REPO_ROOT = fileURLToPath(new URL('../../..', import.meta.url));
const read = (rel: string) => readFileSync(join(REPO_ROOT, rel), 'utf8');

const sha = (b: Uint8Array | string) => createHash('sha256').update(b).digest('hex');
const COMMIT = 'a'.repeat(40);

const CATALOG = [
  'nombre;nombre_en;parte_cuerpo;musculo_principal;equipamiento;alias',
  'Press de banca;Barbell bench press;pecho;pectoral;barra|banco;',
  'Dominadas;Pull-up;espalda;dorsal ancho;barra de dominadas;',
  'Sentadilla;Barbell back squat;piernas;cuádriceps;barra;',
  'Trote;Treadmill run;cardio;sistema cardiovascular;cinta de correr;',
  'Estiramiento de isquios;Hamstring stretch;piernas;isquiotibiales;ninguno;',
].join('\n');
const TIPS_NONE = 'nombre_en;posicion_inicial;ejecucion;errores_comunes;respiracion;revisado\nBarbell bench press;a;b;c;d;no\n';
const TIPS_OK = 'nombre_en;posicion_inicial;ejecucion;errores_comunes;respiracion;revisado\nBarbell bench press;a;b;c;d;si\n';

interface FakeFile {
  bytes: Buffer;
  mime: 'image/png' | 'video/mp4';
  role: 'pose1' | 'pose2' | 'clip';
}

function fakeFile(seed: string, role: FakeFile['role']): FakeFile {
  return { bytes: Buffer.from(`fake-${role}-${seed}`), mime: role === 'clip' ? 'video/mp4' : 'image/png', role };
}

function mediaEntry(slug: string, f: FakeFile) {
  const hash = sha(f.bytes);
  const ext = f.mime === 'video/mp4' ? 'mp4' : 'png';
  return {
    role: f.role,
    upstreamPath: `media/${slug}-${f.role}.${ext}`,
    file: `${slug}-${f.role}.${hash.slice(0, 12)}.${ext}`,
    mime: f.mime,
    sha256: hash,
    bytes: f.bytes.length,
    width: 640,
    height: 480,
    ...(f.role === 'clip' ? { durationMs: 5000 } : {}),
  };
}

function manifestWith(nameEn: string, opts: { clip?: boolean; reviewer?: string; ref?: string; license?: string } = {}) {
  const slug = slugify(nameEn);
  const files = [fakeFile(slug, 'pose1'), fakeFile(slug, 'pose2'), ...(opts.clip ? [fakeFile(slug, 'clip')] : [])];
  const licenseBytes = Buffer.from('license text');
  return {
    schemaVersion: 1,
    sources: [
      {
        id: 'src',
        name: 'Fuente de prueba',
        repoUrl: 'https://github.com/example/media',
        commit: COMMIT,
        licenseFiles: [{ path: 'LICENSE.md', sha256: sha(licenseBytes) }],
        consultedAt: '2026-12-12',
        legalApproval: {
          ref: opts.ref ?? 'docs/legal/ejecucion.md',
          approvedAt: '2026-12-13',
          humanReviewer: opts.reviewer ?? 'Revisor de prueba',
        },
      },
    ],
    credits: [
      {
        id: 'cred',
        author: 'Autor',
        licenseName: opts.license ?? 'CC BY-SA 4.0',
        licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
        originUrl: 'https://github.com/example/media',
        changes: 'Sin cambios',
      },
    ],
    items: [{ nameEn, sourceId: 'src', creditId: 'cred', files: files.map((f) => mediaEntry(slug, f)), status: 'active' }],
  };
}

const ctx = (manifest: unknown, over: Partial<Parameters<typeof checkManifest>[0]> = {}) => ({
  manifestText: JSON.stringify(manifest),
  catalogCsv: CATALOG,
  techniqueCsv: TIPS_OK,
  coreMarkdown: '## Anexo: Lista núcleo propuesta (Q-17)\n\n| # | nombre_en | Grupo |\n|---|---|---|\n| 1 | Barbell bench press | Pecho |\n| 2 | Treadmill run | Cardio |\n',
  fileExists: (rel: string) => rel === 'docs/legal/ejecucion.md',
  ...over,
});

describe('checkManifest', () => {
  it('accepts the empty manifest and prints the coverage line', () => {
    const r = checkManifest(ctx(EMPTY_MEDIA_MANIFEST));
    assert.deepEqual(r.errors, []);
    // 5 filas, 2 no elegibles (cardio y stretch): quedan 3. Núcleo de prueba: 2 nombres, 1 elegible.
    assert.equal(
      r.line,
      'elegibles 3 | con poses 0 | con clip 0 (≤ 30) | núcleo elegible con demostración 0/1 | biblioteca 0.0 MB de 25',
    );
  });

  it('accepts a valid manifest and counts poses, clips and the core', () => {
    const r = checkManifest(ctx(manifestWith('Barbell bench press', { clip: true })));
    assert.deepEqual(r.errors, []);
    assert.match(r.line, /con poses 1 \| con clip 1 \(≤ 30\) \| núcleo elegible con demostración 1\/1/u);
  });

  it('rejects text that is not JSON', () => {
    const r = checkManifest(ctx(null, { manifestText: '{ no es json' }));
    assert.equal(r.errors.length, 1);
    assert.match(r.errors[0] ?? '', /JSON/u);
  });

  it('rejects a manifest the shared schema rejects (R1 to R10)', () => {
    const m = manifestWith('Barbell bench press');
    m.credits[0]!.licenseName = 'CC BY-NC 4.0';
    const r = checkManifest(ctx(m));
    assert.ok(r.errors.some((e) => e.includes('licenseName')));
  });

  it('rejects a sha256 that does not match the file name (R3)', () => {
    const m = manifestWith('Barbell bench press');
    m.items[0]!.files[0]!.sha256 = 'b'.repeat(64);
    const r = checkManifest(ctx(m));
    assert.ok(r.errors.some((e) => e.includes('R3')));
  });

  it('rejects a duplicated active nameEn (R7)', () => {
    const m = manifestWith('Barbell bench press');
    const second = structuredClone(m.items[0]!);
    second.files = second.files.map((f) => ({ ...f, file: f.file.replace(/^barbell/u, 'barbel2') }));
    m.items.push(second);
    const r = checkManifest(ctx(m));
    assert.ok(r.errors.some((e) => e.includes('R7')));
  });

  it('rejects a nameEn that is not in the catalog', () => {
    const r = checkManifest(ctx(manifestWith('Made-up exercise')));
    assert.ok(r.errors.some((e) => e.includes('Made-up exercise') && e.includes('catálogo')));
  });

  it('rejects an active nameEn that is not demo-eligible (cardio)', () => {
    const r = checkManifest(ctx(manifestWith('Treadmill run')));
    assert.ok(r.errors.some((e) => e.includes('Treadmill run') && e.includes('elegible')));
  });

  it('rejects an active stretch exercise', () => {
    const r = checkManifest(ctx(manifestWith('Hamstring stretch')));
    assert.ok(r.errors.some((e) => e.includes('Hamstring stretch') && e.includes('elegible')));
  });

  it('does not require the catalog for retired items', () => {
    const m = manifestWith('Made-up exercise');
    m.items[0]!.status = 'retired';
    (m.items[0] as { retiredReason?: string }).retiredReason = 'retirado de prueba';
    assert.deepEqual(checkManifest(ctx(m)).errors, []);
  });

  it('rejects a library over the byte budget (R8)', () => {
    const m = manifestWith('Barbell bench press');
    const base = m.items[0]!;
    // 130 ejercicios x 2 poses x 99 000 bytes = 25,7 MB > 25 MB.
    for (let i = 0; i < 130; i += 1) {
      const files = base.files.slice(0, 2).map((f, j) => ({ ...f, file: `padding-${i}-${j}.${f.sha256.slice(0, 12)}.png`, bytes: 99_000 }));
      m.items.push({ ...base, nameEn: `Padding ${i}`, files });
    }
    const r = checkManifest(ctx(m, { manifestText: JSON.stringify(m), catalogCsv: CATALOG }));
    assert.ok(r.errors.some((e) => e.includes('R8')));
  });

  it('rejects a manifest bigger than manifestMaxBytes', () => {
    const r = checkManifest(ctx(EMPTY_MEDIA_MANIFEST, { manifestText: JSON.stringify(EMPTY_MEDIA_MANIFEST) + ' '.repeat(153_600) }));
    assert.ok(r.errors.some((e) => e.includes('153600')));
  });

  it('rejects an exercise with a clip when its tips are not published', () => {
    const noTips = checkManifest(ctx(manifestWith('Barbell bench press', { clip: true }), { techniqueCsv: TIPS_NONE }));
    assert.ok(noTips.errors.some((e) => e.includes('consejos')));
    const missingRow = checkManifest(ctx(manifestWith('Barbell bench press', { clip: true }), { techniqueCsv: '' }));
    assert.ok(missingRow.errors.some((e) => e.includes('consejos')));
  });

  it('accepts poses without published tips (only clips require them)', () => {
    const r = checkManifest(ctx(manifestWith('Barbell bench press'), { techniqueCsv: TIPS_NONE }));
    assert.deepEqual(r.errors, []);
  });

  it('rejects a legalApproval.ref that does not exist in the repo', () => {
    const r = checkManifest(ctx(manifestWith('Barbell bench press', { ref: 'docs/legal/no-existe.md' })));
    assert.ok(r.errors.some((e) => e.includes('legalApproval.ref') && e.includes('no-existe.md')));
  });

  it('rejects a pending human reviewer', () => {
    for (const reviewer of ['PENDIENTE', ' pendiente ']) {
      const r = checkManifest(ctx(manifestWith('Barbell bench press', { reviewer })));
      assert.ok(r.errors.some((e) => e.includes('humanReviewer')), reviewer);
    }
  });
});

describe('rawUrl', () => {
  const source = { repoUrl: 'https://github.com/owner/repo', commit: COMMIT };
  it('builds only raw.githubusercontent.com URLs from repoUrl and commit', () => {
    assert.equal(rawUrl(source, 'dist/png/0001-relaxation.png'), `https://raw.githubusercontent.com/owner/repo/${COMMIT}/dist/png/0001-relaxation.png`);
  });
  it('rejects hosts other than github.com, extra path or userinfo in repoUrl', () => {
    for (const repoUrl of ['https://evil.example/owner/repo', 'http://github.com/owner/repo', 'https://github.com/owner', 'https://user@github.com/owner/repo', 'https://github.com/owner/repo/tree/main']) {
      assert.throws(() => rawUrl({ ...source, repoUrl }, 'a.png'), /repoUrl/u, repoUrl);
    }
  });
  it('rejects traversal, absolute paths, queries and fragments in upstreamPath', () => {
    for (const p of ['../x.png', 'a/../../x.png', '/x.png', 'a.png?x=1', 'a.png#f', 'a\\b.png', '']) {
      assert.throws(() => rawUrl(source, p), /upstreamPath/u, p);
    }
  });
});

describe('fetchMedia', () => {
  let dir: string;
  let out: string;
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'bg-media-'));
    out = join(dir, 'exercise-media');
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  const LICENSE_BYTES = Buffer.from('license text');
  function serve(manifest: ExerciseMediaManifest, overrides: Record<string, () => Response> = {}) {
    const bytesByUrl = new Map<string, Buffer>();
    const slugOf = (n: string) => slugify(n);
    for (const it of manifest.items) {
      for (const f of it.files) {
        bytesByUrl.set(`https://raw.githubusercontent.com/example/media/${COMMIT}/${f.upstreamPath}`, fakeFile(slugOf(it.nameEn), f.role).bytes);
      }
    }
    bytesByUrl.set(`https://raw.githubusercontent.com/example/media/${COMMIT}/LICENSE.md`, LICENSE_BYTES);
    const calls: { url: string; init?: RequestInit }[] = [];
    const fetchFn = (async (input: string | URL | Request, init?: RequestInit) => {
      const url = String(input);
      calls.push({ url, init });
      const o = overrides[url];
      if (o) return o();
      const b = bytesByUrl.get(url);
      return b ? new Response(new Uint8Array(b), { status: 200 }) : new Response('nope', { status: 404 });
    }) as typeof fetch;
    return { fetchFn, calls };
  }
  const parsed = (m: unknown) => exerciseMediaManifestSchema.parse(m);
  const noSleep = async () => {};

  it('downloads each active file, verifies it and writes it atomically', async () => {
    const m = parsed(manifestWith('Barbell bench press', { clip: true }));
    const { fetchFn, calls } = serve(m);
    const r = await fetchMedia({ manifest: m, outDir: out, fetchFn, sleep: noSleep });
    assert.deepEqual(r.errors, []);
    assert.equal(r.downloaded, 3);
    for (const f of m.items[0]!.files) {
      assert.equal(sha(readFileSync(join(out, f.file))), f.sha256);
    }
    // sin temporales y con el aviso de licencias
    assert.deepEqual(readdirSync(out).filter((n) => n.includes('.tmp')), []);
    assert.match(readFileSync(join(out, 'LICENSES.txt'), 'utf8'), /Apache-2\.0/u);
    // solo host permitido, sin redirecciones y con tiempo de espera
    for (const c of calls) {
      assert.ok(c.url.startsWith('https://raw.githubusercontent.com/'), c.url);
      assert.equal(c.init?.redirect, 'error');
      assert.ok(c.init?.signal instanceof AbortSignal);
    }
  });

  it('does not download again what is already there with the right hash', async () => {
    const m = parsed(manifestWith('Barbell bench press'));
    const first = serve(m);
    await fetchMedia({ manifest: m, outDir: out, fetchFn: first.fetchFn, sleep: noSleep });
    const second = serve(m);
    const r = await fetchMedia({ manifest: m, outDir: out, fetchFn: second.fetchFn, sleep: noSleep });
    assert.deepEqual(r.errors, []);
    assert.equal(r.downloaded, 0);
    assert.equal(r.kept, 2);
    // solo pide los archivos de licencia
    assert.ok(second.calls.every((c) => c.url.endsWith('LICENSE.md')));
  });

  it('deletes what is not active and keeps only active files and LICENSES.txt', async () => {
    mkdirSync(out, { recursive: true });
    writeFileSync(join(out, 'viejo.aaaaaaaaaaaa.png'), 'x');
    writeFileSync(join(out, 'sobra.txt'), 'x');
    mkdirSync(join(out, 'subcarpeta'));
    const m = parsed(manifestWith('Barbell bench press'));
    const { fetchFn } = serve(m);
    const r = await fetchMedia({ manifest: m, outDir: out, fetchFn, sleep: noSleep });
    assert.deepEqual(r.errors, []);
    assert.deepEqual(r.removed.sort(), ['viejo.aaaaaaaaaaaa.png']);
    assert.deepEqual(r.skipped.sort(), ['sobra.txt', 'subcarpeta']);
    const names = readdirSync(out).sort();
    assert.deepEqual(names, [...m.items[0]!.files.map((f) => f.file), 'LICENSES.txt', 'sobra.txt', 'subcarpeta'].sort());
  });

  it('only removes media files, leftover temporaries and never foreign files or folders (S-03)', async () => {
    mkdirSync(out, { recursive: true });
    writeFileSync(join(out, 'viejo.aaaaaaaaaaaa.png'), 'x');
    writeFileSync(join(out, '.viejo.aaaaaaaaaaaa.png.1234.tmp'), 'x');
    writeFileSync(join(out, 'notas.md'), 'ajeno');
    writeFileSync(join(out, '.env'), 'ajeno');
    mkdirSync(join(out, 'subcarpeta'));
    writeFileSync(join(out, 'subcarpeta', 'dentro.txt'), 'ajeno');
    mkdirSync(join(out, 'falsa.aaaaaaaaaaaa.png')); // carpeta con nombre de medio: no se borra recursivamente
    writeFileSync(join(out, 'falsa.aaaaaaaaaaaa.png', 'dentro.txt'), 'ajeno');
    const { fetchFn } = serve(EMPTY_MEDIA_MANIFEST);
    const r = await fetchMedia({ manifest: EMPTY_MEDIA_MANIFEST, outDir: out, fetchFn, sleep: noSleep });
    assert.deepEqual(r.errors, []);
    assert.deepEqual(r.removed.sort(), ['.viejo.aaaaaaaaaaaa.png.1234.tmp', 'viejo.aaaaaaaaaaaa.png']);
    assert.deepEqual(r.skipped.sort(), ['.env', 'falsa.aaaaaaaaaaaa.png', 'notas.md', 'subcarpeta']);
    assert.equal(readFileSync(join(out, 'notas.md'), 'utf8'), 'ajeno');
    assert.equal(readFileSync(join(out, '.env'), 'utf8'), 'ajeno');
    assert.equal(readFileSync(join(out, 'subcarpeta', 'dentro.txt'), 'utf8'), 'ajeno');
    assert.equal(readFileSync(join(out, 'falsa.aaaaaaaaaaaa.png', 'dentro.txt'), 'utf8'), 'ajeno');
  });

  it('refuses an outDir whose last segment is not exercise-media and touches nothing (S-03)', async () => {
    const wrong = join(dir, 'datos-importantes');
    mkdirSync(wrong, { recursive: true });
    writeFileSync(join(wrong, 'viejo.aaaaaaaaaaaa.png'), 'x');
    const { fetchFn, calls } = serve(EMPTY_MEDIA_MANIFEST);
    const r = await fetchMedia({ manifest: EMPTY_MEDIA_MANIFEST, outDir: wrong, fetchFn, sleep: noSleep });
    assert.equal(r.errors.length, 1);
    assert.match(r.errors[0]!, /exercise-media/u);
    assert.equal(calls.length, 0);
    assert.deepEqual(readdirSync(wrong), ['viejo.aaaaaaaaaaaa.png']);
    assert.equal(existsSync(join(wrong, 'LICENSES.txt')), false);
  });

  it('refuses a filesystem root or a path that only contains exercise-media in the middle (S-03)', async () => {
    const { fetchFn } = serve(EMPTY_MEDIA_MANIFEST);
    for (const bad of ['/', join(dir, 'exercise-media', 'otra'), `${out}-viejo`]) {
      const r = await fetchMedia({ manifest: EMPTY_MEDIA_MANIFEST, outDir: bad, fetchFn, sleep: noSleep });
      assert.equal(r.errors.length, 1, bad);
    }
    assert.equal(existsSync(join(dir, 'exercise-media', 'otra')), false);
  });

  it('cleans the folder and downloads nothing for the empty manifest', async () => {
    mkdirSync(out, { recursive: true });
    writeFileSync(join(out, 'viejo.aaaaaaaaaaaa.png'), 'x');
    const { fetchFn, calls } = serve(EMPTY_MEDIA_MANIFEST);
    const r = await fetchMedia({ manifest: EMPTY_MEDIA_MANIFEST, outDir: out, fetchFn, sleep: noSleep });
    assert.deepEqual(r.errors, []);
    assert.equal(calls.length, 0);
    assert.deepEqual(readdirSync(out), ['LICENSES.txt']);
  });

  it('does not touch retired items', async () => {
    const m = manifestWith('Barbell bench press');
    m.items[0]!.status = 'retired';
    (m.items[0] as { retiredReason?: string }).retiredReason = 'retirado';
    const { fetchFn, calls } = serve(parsed(m));
    const r = await fetchMedia({ manifest: parsed(m), outDir: out, fetchFn, sleep: noSleep });
    assert.deepEqual(r.errors, []);
    assert.equal(calls.length, 0);
  });

  it('fails without any request when repoUrl is not a GitHub repository', async () => {
    const m = manifestWith('Barbell bench press');
    m.sources[0]!.repoUrl = 'https://evil.example/example/media';
    const { fetchFn, calls } = serve(parsed(manifestWith('Barbell bench press')));
    const r = await fetchMedia({ manifest: parsed(m), outDir: out, fetchFn, sleep: noSleep });
    assert.ok(r.errors.some((e) => e.includes('repoUrl')));
    assert.equal(calls.length, 0);
  });

  it('fails when the network refuses a redirect and writes nothing', async () => {
    const m = parsed(manifestWith('Barbell bench press'));
    const redirecting = (async (_u: string | URL | Request, init?: RequestInit) => {
      assert.equal(init?.redirect, 'error');
      throw new TypeError('fetch failed: redirect mode is set to error');
    }) as typeof fetch;
    const r = await fetchMedia({ manifest: m, outDir: out, fetchFn: redirecting, sleep: noSleep, maxAttempts: 1 });
    assert.ok(r.errors.length >= 1);
    assert.equal(r.downloaded, 0);
    assert.deepEqual(existsSync(out) ? readdirSync(out).filter((n) => n !== 'LICENSES.txt') : [], []);
  });

  it('fails when a file exceeds the role limit and writes nothing', async () => {
    const m = parsed(manifestWith('Barbell bench press'));
    const target = `https://raw.githubusercontent.com/example/media/${COMMIT}/${m.items[0]!.files[0]!.upstreamPath}`;
    const { fetchFn } = serve(m, { [target]: () => new Response(new Uint8Array(102_401), { status: 200 }) });
    const r = await fetchMedia({ manifest: m, outDir: out, fetchFn, sleep: noSleep });
    assert.ok(r.errors.some((e) => e.includes('límite')));
    assert.equal(existsSync(join(out, m.items[0]!.files[0]!.file)), false);
  });

  it('fails when the byte count differs from the manifest', async () => {
    const m = parsed(manifestWith('Barbell bench press'));
    const target = `https://raw.githubusercontent.com/example/media/${COMMIT}/${m.items[0]!.files[0]!.upstreamPath}`;
    const { fetchFn } = serve(m, { [target]: () => new Response(new Uint8Array(10), { status: 200 }) });
    const r = await fetchMedia({ manifest: m, outDir: out, fetchFn, sleep: noSleep });
    assert.ok(r.errors.some((e) => e.includes('bytes')));
  });

  it('fails when the sha256 differs even with the same size, and leaves no file', async () => {
    const m = parsed(manifestWith('Barbell bench press'));
    const f = m.items[0]!.files[0]!;
    const target = `https://raw.githubusercontent.com/example/media/${COMMIT}/${f.upstreamPath}`;
    const { fetchFn } = serve(m, { [target]: () => new Response(new Uint8Array(f.bytes).fill(7), { status: 200 }) });
    const r = await fetchMedia({ manifest: m, outDir: out, fetchFn, sleep: noSleep });
    assert.ok(r.errors.some((e) => e.includes('sha256')));
    assert.equal(existsSync(join(out, f.file)), false);
    assert.deepEqual(readdirSync(out).filter((n) => n.includes('.tmp')), []);
  });

  it('fails when a license file has another sha256', async () => {
    const m = parsed(manifestWith('Barbell bench press'));
    const target = `https://raw.githubusercontent.com/example/media/${COMMIT}/LICENSE.md`;
    const { fetchFn } = serve(m, { [target]: () => new Response('otra licencia', { status: 200 }) });
    const r = await fetchMedia({ manifest: m, outDir: out, fetchFn, sleep: noSleep });
    assert.ok(r.errors.some((e) => e.includes('LICENSE.md')));
  });

  it('retries a 503 with backoff and then succeeds', async () => {
    const m = parsed(manifestWith('Barbell bench press'));
    const f = m.items[0]!.files[0]!;
    const target = `https://raw.githubusercontent.com/example/media/${COMMIT}/${f.upstreamPath}`;
    let hits = 0;
    const { fetchFn, calls } = serve(m, {
      [target]: () => {
        hits += 1;
        return hits === 1 ? new Response('busy', { status: 503 }) : new Response(new Uint8Array(fakeFile('barbell-bench-press', 'pose1').bytes), { status: 200 });
      },
    });
    const sleeps: number[] = [];
    const r = await fetchMedia({ manifest: m, outDir: out, fetchFn, sleep: async (ms) => void sleeps.push(ms) });
    assert.deepEqual(r.errors, []);
    assert.equal(calls.filter((c) => c.url === target).length, 2);
    assert.equal(sleeps.length, 1);
    assert.ok((sleeps[0] ?? 0) > 0);
  });

  it('does not retry a definitive 404', async () => {
    const m = parsed(manifestWith('Barbell bench press'));
    const f = m.items[0]!.files[0]!;
    const target = `https://raw.githubusercontent.com/example/media/${COMMIT}/${f.upstreamPath}`;
    const { fetchFn, calls } = serve(m, { [target]: () => new Response('nope', { status: 404 }) });
    const sleeps: number[] = [];
    const r = await fetchMedia({ manifest: m, outDir: out, fetchFn, sleep: async (ms) => void sleeps.push(ms) });
    assert.ok(r.errors.some((e) => e.includes('404')));
    assert.equal(calls.filter((c) => c.url === target).length, 1);
    assert.equal(sleeps.length, 0);
  });

  it('gives up after maxAttempts on a persistent 429', async () => {
    const m = parsed(manifestWith('Barbell bench press'));
    const f = m.items[0]!.files[0]!;
    const target = `https://raw.githubusercontent.com/example/media/${COMMIT}/${f.upstreamPath}`;
    const { fetchFn, calls } = serve(m, { [target]: () => new Response('slow down', { status: 429 }) });
    const r = await fetchMedia({ manifest: m, outDir: out, fetchFn, sleep: noSleep, maxAttempts: 3 });
    assert.ok(r.errors.some((e) => e.includes('429')));
    assert.equal(calls.filter((c) => c.url === target).length, 3);
  });
});

describe('buildEverkineticManifest', () => {
  const pairing: Pairing = {
    schemaVersion: 1,
    source: {
      id: 'everkinetic',
      name: 'Everkinetic (everkinetic/data)',
      repoUrl: 'https://github.com/everkinetic/data',
      commit: COMMIT,
      consultedAt: '2026-12-12',
      licenseFiles: [{ path: 'LICENSE.md', sha256: 'c'.repeat(64) }],
    },
    credit: {
      id: 'everkinetic',
      author: 'Everkinetic',
      licenseName: 'CC BY-SA 4.0',
      licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
      originUrl: 'https://github.com/everkinetic/data',
      changes: 'Sin cambios',
    },
    entries: [
      {
        nameEn: 'Barbell bench press',
        confidence: 'exact',
        upstreamId: '0042',
        upstreamTitle: 'Bench Press: Barbell',
        pose1: { upstreamPath: 'dist/png/0042-relaxation.png', bytes: 30_000, width: 900, height: 800, sha256: 'd'.repeat(64) },
        pose2: { upstreamPath: 'dist/png/0042-tension.png', bytes: 31_000, width: 900, height: 800, sha256: 'e'.repeat(64) },
      },
    ],
  };
  const approval = { ref: 'docs/legal/ejecucion.md', approvedAt: '2026-12-20', humanReviewer: 'Persona Revisora' };

  it('turns the pairing into a manifest that the shared schema accepts', () => {
    const m = buildEverkineticManifest(pairing, approval);
    const parsedOk = exerciseMediaManifestSchema.safeParse(m);
    assert.ok(parsedOk.success, JSON.stringify(parsedOk.error?.issues));
    const item = m.items[0]!;
    assert.equal(item.status, 'active');
    assert.deepEqual(item.files.map((f) => f.role), ['pose1', 'pose2']);
    assert.equal(item.files[0]!.file, `barbell-bench-press-pose1.${'d'.repeat(12)}.png`);
    assert.equal(item.files[1]!.file, `barbell-bench-press-pose2.${'e'.repeat(12)}.png`);
    assert.equal(m.sources[0]!.legalApproval.humanReviewer, 'Persona Revisora');
  });

  it('keeps other sources and replaces only everkinetic when merging', () => {
    const other = manifestWith('Pull-up', { clip: true });
    const merged = buildEverkineticManifest(pairing, approval, exerciseMediaManifestSchema.parse(other));
    assert.deepEqual(merged.sources.map((s) => s.id).sort(), ['everkinetic', 'src']);
    assert.deepEqual(merged.items.map((i) => i.nameEn).sort(), ['Barbell bench press', 'Pull-up']);
    const again = buildEverkineticManifest(pairing, approval, merged);
    assert.deepEqual(again, merged);
  });

  it('refuses a pending or empty approval', () => {
    for (const humanReviewer of ['PENDIENTE', ' ', '']) {
      assert.throws(() => buildEverkineticManifest(pairing, { ...approval, humanReviewer }), /aprobaci/iu, humanReviewer);
    }
    assert.throws(() => buildEverkineticManifest(pairing, { ...approval, approvedAt: 'mañana' }), /aprobaci/iu);
    assert.throws(() => buildEverkineticManifest(pairing, { ...approval, ref: '../x.md' }), /aprobaci/iu);
  });

  it('slugify gives file-safe names', () => {
    assert.equal(slugify("Farmer's walk"), 'farmers-walk');
    assert.equal(slugify('21s curl'), '21s-curl');
    assert.equal(slugify('EZ-bar curl'), 'ez-bar-curl');
  });
});

describe('repository files', () => {
  const catalogCsv = read('catalog/own/nombres-ejercicios.csv');
  const techniqueCsv = read('catalog/own/tecnica.csv');
  const coreMarkdown = read('docs/requisitos/ficha-visual-ejercicios.md');
  const fileExists = (rel: string) => existsSync(join(REPO_ROOT, rel));
  const manifestPath = 'apps/web/src/assets/exercise-media/exercise-media.manifest.json';
  const pendingPath = 'apps/web/src/assets/exercise-media/exercise-media.manifest.pending.json';

  it('the active manifest is valid and, for now, empty (no legal approval yet)', () => {
    const r = checkManifest({ manifestText: read(manifestPath), catalogCsv, techniqueCsv, coreMarkdown, fileExists });
    assert.deepEqual(r.errors, []);
    assert.deepEqual(JSON.parse(read(manifestPath)), EMPTY_MEDIA_MANIFEST);
    assert.match(r.line, /^elegibles 264 \| con poses 0 \| con clip 0 \(≤ 30\) \| núcleo elegible con demostración 0\/58 \| biblioteca 0\.0 MB de 25$/u);
  });

  it('the pending manifest is rejected on purpose until a human approves the legal opinion', () => {
    const r = checkManifest({ manifestText: read(pendingPath), catalogCsv, techniqueCsv, coreMarkdown, fileExists });
    assert.ok(r.errors.some((e) => e.includes('humanReviewer')), r.errors.join('\n'));
    // y solo por eso: lo demás (esquema, catálogo, elegibilidad, presupuesto) está bien
    assert.deepEqual(r.errors.filter((e) => !e.includes('humanReviewer')), []);
  });

  it('the pairing table is consistent with the catalog and with the pending manifest', () => {
    const pairing = JSON.parse(read('apps/web/src/assets/exercise-media/everkinetic-pairing.json')) as Pairing;
    assert.deepEqual(checkPairing(pairing, catalogCsv), []);
    const rebuilt = buildEverkineticManifest(pairing, { ref: 'docs/legal/ejecucion.md', approvedAt: '1970-01-01', humanReviewer: 'PENDIENTE' }, undefined, { allowPending: true });
    assert.deepEqual(JSON.parse(read(pendingPath)), JSON.parse(JSON.stringify(rebuilt)));
  });

  it('the credit says only «Sin cambios» in the pairing table and the pending manifest (docs/ux/textos/ejecucion.md)', () => {
    const pairing = JSON.parse(read('apps/web/src/assets/exercise-media/everkinetic-pairing.json')) as Pairing;
    assert.equal(pairing.credit.changes, 'Sin cambios');
    const pending = JSON.parse(read(pendingPath)) as ExerciseMediaManifest;
    assert.deepEqual(pending.credits.map((c) => c.changes), ['Sin cambios']);
  });
});

describe('checkPairing', () => {
  const entry = (nameEn: string, id: string) => ({
    nameEn,
    confidence: 'exact' as const,
    upstreamId: id,
    upstreamTitle: 't',
    pose1: { upstreamPath: `dist/png/${id}-relaxation.png`, bytes: 1000, width: 10, height: 10, sha256: 'a'.repeat(64) },
    pose2: { upstreamPath: `dist/png/${id}-tension.png`, bytes: 1000, width: 10, height: 10, sha256: 'b'.repeat(64) },
  });
  const base = (entries: Pairing['entries']): Pairing => ({
    schemaVersion: 1,
    source: { id: 'everkinetic', name: 'x', repoUrl: 'https://github.com/everkinetic/data', commit: COMMIT, consultedAt: '2026-12-12', licenseFiles: [{ path: 'LICENSE.md', sha256: 'c'.repeat(64) }] },
    credit: { id: 'everkinetic', author: 'Everkinetic', licenseName: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/', originUrl: 'https://github.com/everkinetic/data', changes: 'Sin cambios' },
    entries,
  });

  it('accepts eligible catalog names', () => {
    assert.deepEqual(checkPairing(base([entry('Barbell bench press', '0042')]), CATALOG), []);
  });
  it('rejects a credit whose changes repeat the alternation text', () => {
    const p = base([entry('Barbell bench press', '0042')]);
    p.credit.changes = 'Sin cambios. Se muestran alternadas.';
    assert.ok(checkPairing(p, CATALOG).some((e) => e.includes('Sin cambios')));
  });
  it('rejects unknown, non-eligible and duplicated names, and reused upstream ids', () => {
    const errs = checkPairing(base([entry('Nope', '0001'), entry('Treadmill run', '0002'), entry('Pull-up', '0003'), entry('Pull-up', '0003')]), CATALOG);
    assert.ok(errs.some((e) => e.includes('Nope')));
    assert.ok(errs.some((e) => e.includes('Treadmill run')));
    assert.ok(errs.some((e) => e.includes('duplicad')));
  });
});

describe('checkMediaFiles (S-01)', () => {
  let dir: string;
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'bg-media-files-'));
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it('passes for the empty manifest even when the folder does not exist', () => {
    assert.deepEqual(checkMediaFiles(EMPTY_MEDIA_MANIFEST, join(dir, 'no-existe')), []);
  });

  it('reports every active file that is missing, including LICENSES.txt', () => {
    const m = exerciseMediaManifestSchema.parse(manifestWith('Barbell bench press'));
    const errors = checkMediaFiles(m, dir);
    for (const f of m.items[0]!.files) assert.ok(errors.some((e) => e.includes(f.file)), f.file);
    assert.ok(errors.some((e) => e.includes('LICENSES.txt')));
  });

  it('passes when every active file and LICENSES.txt are present', () => {
    const m = exerciseMediaManifestSchema.parse(manifestWith('Barbell bench press'));
    for (const f of m.items[0]!.files) writeFileSync(join(dir, f.file), 'x');
    writeFileSync(join(dir, 'LICENSES.txt'), 'x');
    assert.deepEqual(checkMediaFiles(m, dir), []);
  });

  it('ignores retired items', () => {
    const raw = manifestWith('Barbell bench press');
    raw.items[0]!.status = 'retired';
    (raw.items[0] as { retiredReason?: string }).retiredReason = 'retirado';
    writeFileSync(join(dir, 'LICENSES.txt'), 'x');
    assert.deepEqual(checkMediaFiles(exerciseMediaManifestSchema.parse(raw), dir), []);
  });

  it('treats a folder with the file name as missing', () => {
    const m = exerciseMediaManifestSchema.parse(manifestWith('Barbell bench press'));
    for (const f of m.items[0]!.files) mkdirSync(join(dir, f.file));
    writeFileSync(join(dir, 'LICENSES.txt'), 'x');
    assert.equal(checkMediaFiles(m, dir).length, m.items[0]!.files.length);
  });
});

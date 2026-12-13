import type { ExerciseMediaManifest, MediaFile } from '@app/shared';

/** Poses y fotogramas: los guarda el service worker al verlos (ADR 0015, D3). */
export const IMAGE_CACHE = 'exercise-media-img-v1';
/** Clips: solo los escribe la app, completos y verificados; el service worker únicamente los lee con rangos. */
export const CLIP_CACHE = 'exercise-media-clip-v1';
export const CLIP_CACHE_MAX_BYTES = 30_000_000;
export const mediaUrl = (file: string) => `/exercise-media/${file}`;

export type SaveResult = 'saved' | 'already' | 'quota' | 'integrity' | 'network';

export interface CacheDeps {
  caches: CacheStorage;
  fetch: typeof fetch;
  subtle: SubtleCrypto;
  maxBytes: number;
  /** Tiempo máximo de la descarga completa de un clip. */
  timeoutMs: number;
}

export const CLIP_DOWNLOAD_TIMEOUT_MS = 20_000;

function resolve(deps: Partial<CacheDeps> = {}): CacheDeps {
  return { caches: deps.caches ?? globalThis.caches, fetch: deps.fetch ?? globalThis.fetch.bind(globalThis), subtle: deps.subtle ?? globalThis.crypto.subtle, maxBytes: deps.maxBytes ?? CLIP_CACHE_MAX_BYTES, timeoutMs: deps.timeoutMs ?? CLIP_DOWNLOAD_TIMEOUT_MS };
}

/** `caches` no existe en contextos no seguros ni en jsdom: sin él no hay nada guardado. */
function hasCaches(deps: Partial<CacheDeps> = {}): boolean {
  return (deps.caches ?? globalThis.caches) !== undefined;
}

const fileOf = (url: string) => url.split('/').pop() ?? '';

async function sha256Hex(subtle: SubtleCrypto, data: ArrayBuffer): Promise<string> {
  const digest = new Uint8Array(await subtle.digest('SHA-256', data));
  return [...digest].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function isClipSaved(file: string, partial?: Partial<CacheDeps>): Promise<boolean> {
  if (!hasCaches(partial)) return false;
  const { caches } = resolve(partial);
  if (!(await caches.has(CLIP_CACHE))) return false;
  const cache = await caches.open(CLIP_CACHE);
  return (await cache.match(mediaUrl(file))) !== undefined;
}

/**
 * Lee el cuerpo por partes con un tope: más de `expected` bytes o un `Content-Length` distinto es un archivo que no es
 * el del manifiesto (S-04). Devuelve `null` en ese caso, sin haberlo leído entero.
 */
async function readCapped(response: Response, expected: number): Promise<ArrayBuffer | null> {
  const declared = response.headers.get('Content-Length');
  if (declared !== null && Number(declared) !== expected) {
    await response.body?.cancel();
    return null;
  }
  if (!response.body) {
    const whole = await response.arrayBuffer();
    return whole.byteLength > expected ? null : whole;
  }
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > expected) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const joined = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    joined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return joined.buffer;
}

/** Un guardado en curso por archivo: un segundo pedido (efecto, «Descargar») espera al primero y no abre otra descarga. */
const inFlight = new Map<string, Promise<SaveResult>>();

export function saveClip(clip: MediaFile, partial?: Partial<CacheDeps>): Promise<SaveResult> {
  const running = inFlight.get(clip.file);
  if (running) return running;
  const started = saveClipOnce(clip, partial).finally(() => inFlight.delete(clip.file));
  inFlight.set(clip.file, started);
  return started;
}

/** Descarga completa (200, sin Range, con tope de tiempo), compara bytes y sha256, desaloja FIFO hasta que quepa y guarda. */
async function saveClipOnce(clip: MediaFile, partial?: Partial<CacheDeps>): Promise<SaveResult> {
  if (!hasCaches(partial)) return 'network';
  const deps = resolve(partial);
  const cache = await deps.caches.open(CLIP_CACHE);
  const url = mediaUrl(clip.file);
  if (await cache.match(url)) return 'already';

  let data: ArrayBuffer | null;
  try {
    const response = await deps.fetch(url, { signal: AbortSignal.timeout(deps.timeoutMs) });
    if (response.status !== 200) return 'network';
    // S-06: antes de leer el cuerpo, el tipo y el tamaño declarados deben ser los del manifiesto.
    const type = response.headers.get('Content-Type')?.split(';')[0]?.trim().toLowerCase();
    if (type !== clip.mime) {
      await response.body?.cancel();
      return 'integrity';
    }
    data = await readCapped(response, clip.bytes);
  } catch {
    return 'network';
  }
  if (data === null) return 'integrity';
  if (data.byteLength !== clip.bytes || (await sha256Hex(deps.subtle, data)) !== clip.sha256) return 'integrity';
  if (clip.bytes > deps.maxBytes) return 'quota';

  // FIFO por orden de inserción; el tamaño de lo guardado sale de su Content-Length.
  const entries: { request: Request; bytes: number }[] = [];
  for (const request of await cache.keys()) {
    const stored = await cache.match(request);
    entries.push({ request, bytes: Number(stored?.headers.get('Content-Length') ?? 0) });
  }
  let total = entries.reduce((sum, e) => sum + e.bytes, 0);
  for (const entry of entries) {
    if (total + clip.bytes <= deps.maxBytes) break;
    await cache.delete(entry.request);
    total -= entry.bytes;
  }

  try {
    await cache.put(url, new Response(data, { status: 200, headers: { 'Content-Type': clip.mime, 'Content-Length': String(clip.bytes) } }));
  } catch (failure) {
    if (failure instanceof DOMException && failure.name === 'QuotaExceededError') return 'quota';
    return 'network';
  }
  return 'saved';
}

export async function removeClip(file: string, partial?: Partial<CacheDeps>): Promise<void> {
  if (!hasCaches(partial)) return;
  const { caches } = resolve(partial);
  if (!(await caches.has(CLIP_CACHE))) return;
  await (await caches.open(CLIP_CACHE)).delete(mediaUrl(file));
}

/** Ejercicios con algo guardado y sus bytes (del manifiesto, no de la red), sumando las dos cachés. */
export async function mediaUsage(manifest: ExerciseMediaManifest, partial?: Partial<CacheDeps>): Promise<{ exercises: number; bytes: number }> {
  if (!hasCaches(partial)) return { exercises: 0, bytes: 0 };
  const { caches } = resolve(partial);
  const opened = await Promise.all([IMAGE_CACHE, CLIP_CACHE].map(async (name) => ((await caches.has(name)) ? caches.open(name) : null)));
  let exercises = 0;
  let bytes = 0;
  for (const item of manifest.items) {
    if (item.status !== 'active') continue;
    let any = false;
    for (const file of item.files) {
      for (const cache of opened) {
        if (cache && (await cache.match(mediaUrl(file.file)))) {
          any = true;
          bytes += file.bytes;
          break;
        }
      }
    }
    if (any) exercises += 1;
  }
  return { exercises, bytes };
}

/** «Borrar demostraciones»: vacía las dos cachés y devuelve los bytes liberados. */
export async function clearMedia(manifest: ExerciseMediaManifest, partial?: Partial<CacheDeps>): Promise<number> {
  if (!hasCaches(partial)) return 0;
  const { caches } = resolve(partial);
  const { bytes } = await mediaUsage(manifest, partial);
  await Promise.all([caches.delete(IMAGE_CACHE), caches.delete(CLIP_CACHE)]);
  return bytes;
}

/** Al arrancar: borra de las dos cachés lo que no está activo (retiro, ADR 0014). */
export async function pruneMedia(active: ReadonlySet<string>, partial?: Partial<CacheDeps>): Promise<void> {
  if (!hasCaches(partial)) return;
  const { caches } = resolve(partial);
  for (const name of [IMAGE_CACHE, CLIP_CACHE]) {
    if (!(await caches.has(name))) continue;
    const cache = await caches.open(name);
    for (const request of await cache.keys()) {
      if (!active.has(fileOf(new URL(request.url, 'http://localhost').pathname))) await cache.delete(request);
    }
  }
}

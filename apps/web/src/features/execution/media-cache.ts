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
}

function resolve(deps: Partial<CacheDeps> = {}): CacheDeps {
  return { caches: deps.caches ?? globalThis.caches, fetch: deps.fetch ?? globalThis.fetch.bind(globalThis), subtle: deps.subtle ?? globalThis.crypto.subtle, maxBytes: deps.maxBytes ?? CLIP_CACHE_MAX_BYTES };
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

/** Descarga completa (200, sin Range), compara bytes y sha256, desaloja FIFO hasta que quepa y guarda. */
export async function saveClip(clip: MediaFile, partial?: Partial<CacheDeps>): Promise<SaveResult> {
  if (!hasCaches(partial)) return 'network';
  const deps = resolve(partial);
  const cache = await deps.caches.open(CLIP_CACHE);
  const url = mediaUrl(clip.file);
  if (await cache.match(url)) return 'already';

  let data: ArrayBuffer;
  try {
    const response = await deps.fetch(url);
    if (response.status !== 200) return 'network';
    data = await response.arrayBuffer();
  } catch {
    return 'network';
  }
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

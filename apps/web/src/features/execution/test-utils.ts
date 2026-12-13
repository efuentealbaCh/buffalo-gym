import { createHash, webcrypto } from 'node:crypto';
import { type ExerciseMediaManifest, type MediaFile, exerciseMediaManifestSchema } from '@app/shared';

/** CacheStorage mínima en memoria, con el orden de inserción de `keys()`. Solo para pruebas. */
export function fakeCaches(options: { quotaBytes?: number } = {}) {
  const stores = new Map<string, Map<string, Response>>();
  const sizeOf = () => [...stores.values()].reduce((sum, store) => sum + [...store.values()].reduce((s, r) => s + Number(r.headers.get('Content-Length') ?? 0), 0), 0);
  const keyOf = (request: RequestInfo | URL) => (request instanceof Request ? new URL(request.url).pathname : String(request));
  const open = async (name: string) => {
    let store = stores.get(name);
    if (!store) stores.set(name, (store = new Map()));
    const own = store;
    return {
      match: async (request: RequestInfo | URL) => own.get(keyOf(request))?.clone(),
      put: async (request: RequestInfo | URL, response: Response) => {
        const added = Number(response.headers.get('Content-Length') ?? 0);
        if (options.quotaBytes !== undefined && sizeOf() + added > options.quotaBytes) {
          throw new DOMException('quota', 'QuotaExceededError');
        }
        own.set(keyOf(request), response);
      },
      delete: async (request: RequestInfo | URL) => own.delete(keyOf(request)),
      keys: async () => [...own.keys()].map((url) => new Request(new URL(url, 'http://localhost'))),
    };
  };
  const caches = {
    open,
    has: async (name: string) => stores.has(name),
    delete: async (name: string) => stores.delete(name),
    keys: async () => [...stores.keys()],
    match: async () => undefined,
  } as unknown as CacheStorage;
  return { caches, stores };
}

export const subtle = webcrypto.subtle as unknown as SubtleCrypto;

export function sha256Of(bytes: Uint8Array): string {
  return createHash('sha256').update(bytes).digest('hex');
}

/** Un clip sintético: el nombre lleva los 12 primeros hex del sha256, como pide el contrato. */
export function makeClip(slug: string, content: Uint8Array): { file: MediaFile; content: Uint8Array } {
  const sha256 = sha256Of(content);
  return {
    content,
    file: { role: 'clip', upstreamPath: `media/${slug}.mp4`, file: `${slug}.${sha256.slice(0, 12)}.mp4`, mime: 'video/mp4', sha256, bytes: content.byteLength, width: 480, height: 270, durationMs: 4000 },
  };
}

export function makePose(slug: string, role: 'pose1' | 'pose2', seed: string): MediaFile {
  const content = new TextEncoder().encode(`${slug}-${role}-${seed}`);
  const sha256 = sha256Of(content);
  return { role, upstreamPath: `png/${slug}-${role}.png`, file: `${slug}.${sha256.slice(0, 12)}.png`, mime: 'image/png', sha256, bytes: 12_000, width: 400, height: 300 };
}

export interface SyntheticItem {
  nameEn: string;
  clip?: Uint8Array;
  licenseName?: 'CC BY-SA 4.0' | 'CC BY 4.0' | 'Public domain';
  /** Por defecto `everkinetic` sin clip (poses) y `bg-media` con clip. */
  sourceId?: string;
  status?: 'active' | 'retired';
}

/** Manifiesto sintético y válido (pasa el esquema): no depende de archivos descargados. */
export function makeManifest(items: SyntheticItem[]): { manifest: ExerciseMediaManifest; clips: Map<string, Uint8Array> } {
  const clips = new Map<string, Uint8Array>();
  const credits = new Map<string, ExerciseMediaManifest['credits'][number]>();
  const manifestItems = items.map((item, index) => {
    const slug = item.nameEn.toLowerCase().replace(/[^a-z0-9]+/gu, '-').replace(/^-|-$/gu, '');
    const licenseName = item.licenseName ?? 'CC BY-SA 4.0';
    const creditId = `credit-${index}`;
    credits.set(creditId, {
      id: creditId,
      author: `Autor ${index}`,
      title: `Obra ${item.nameEn}`,
      licenseName,
      ...(licenseName === 'Public domain' ? {} : { licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/' }),
      originUrl: `https://example.org/origen/${slug}`,
      changes: item.clip ? 'Recortado (2–6 s); Recomprimido a MP4; Sin audio' : 'Sin cambios',
    });
    const files: MediaFile[] = [makePose(slug, 'pose1', String(index)), makePose(slug, 'pose2', String(index))];
    if (item.clip) {
      const clip = makeClip(slug, item.clip);
      clips.set(clip.file.file, clip.content);
      files.push(clip.file);
    }
    return { nameEn: item.nameEn, sourceId: item.sourceId ?? (item.clip ? 'bg-media' : 'everkinetic'), creditId, files, status: item.status ?? 'active', ...(item.status === 'retired' ? { retiredReason: 'prueba' } : {}) };
  });
  const manifest = exerciseMediaManifestSchema.parse({
    schemaVersion: 1,
    sources: [...new Set(manifestItems.map((it) => it.sourceId))].map((id) => ({ id, name: `Fuente ${id}`, repoUrl: 'https://github.com/example/media', commit: 'a'.repeat(40), licenseFiles: [{ path: 'LICENSE.md', sha256: 'b'.repeat(64) }], consultedAt: '2026-12-12', legalApproval: { ref: 'docs/legal/ejecucion.md', approvedAt: '2026-12-12', humanReviewer: 'Prueba' } })),
    credits: [...credits.values()],
    items: manifestItems,
  });
  return { manifest, clips };
}

/** `fetch` falso que sirve los bytes de los clips por URL. */
export function fakeFetch(clips: Map<string, Uint8Array>, overrides: Record<string, Response | Error> = {}): typeof fetch {
  return (async (input: RequestInfo | URL) => {
    const url = String(input);
    const override = overrides[url];
    if (override instanceof Error) throw override;
    if (override) return override;
    const bytes = clips.get(url.split('/').pop() ?? '');
    return bytes ? new Response(new Uint8Array(bytes), { status: 200, headers: { 'Content-Type': 'video/mp4', 'Content-Length': String(bytes.byteLength) } }) : new Response('no', { status: 404 });
  }) as typeof fetch;
}

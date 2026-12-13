import { describe, expect, it } from 'vitest';
import { CLIP_CACHE, IMAGE_CACHE, clearMedia, isClipSaved, mediaUrl, mediaUsage, pruneMedia, removeClip, saveClip } from './media-cache.ts';
import { fakeCaches, fakeFetch, makeManifest, subtle } from './test-utils.ts';

const bytes = (n: number, fill: number) => new Uint8Array(n).fill(fill);

function setup(items: { nameEn: string; clip?: Uint8Array }[] = [{ nameEn: 'Bench Press', clip: bytes(1000, 1) }], options: { quotaBytes?: number; maxBytes?: number } = {}) {
  const { manifest, clips } = makeManifest(items);
  const fake = fakeCaches(options.quotaBytes === undefined ? {} : { quotaBytes: options.quotaBytes });
  const deps = { caches: fake.caches, fetch: fakeFetch(clips), subtle, ...(options.maxBytes === undefined ? {} : { maxBytes: options.maxBytes }) };
  const clipsOf = manifest.items.map((it) => it.files.find((f) => f.role === 'clip')).filter((f) => f !== undefined);
  return { manifest, clips, fake, deps, clipsOf };
}

describe('saveClip', () => {
  it('descarga el clip completo, verifica sha256 y lo guarda con su tipo y tamaño', async () => {
    const { deps, clipsOf, fake } = setup();
    const clip = clipsOf[0]!;
    expect(await isClipSaved(clip.file, deps)).toBe(false);
    expect(await saveClip(clip, deps)).toBe('saved');
    expect(await isClipSaved(clip.file, deps)).toBe(true);
    const stored = await fake.stores.get(CLIP_CACHE)!.get(mediaUrl(clip.file))!;
    expect(stored.status).toBe(200);
    expect(stored.headers.get('Content-Type')).toBe('video/mp4');
    expect(stored.headers.get('Content-Length')).toBe(String(clip.bytes));
  });

  it('devuelve already si ya estaba guardado y no vuelve a pedirlo a la red', async () => {
    const { deps, clipsOf } = setup();
    let calls = 0;
    const counting = { ...deps, fetch: ((...args: Parameters<typeof fetch>) => (calls++, deps.fetch(...args))) as typeof fetch };
    await saveClip(clipsOf[0]!, counting);
    expect(await saveClip(clipsOf[0]!, counting)).toBe('already');
    expect(calls).toBe(1);
  });

  it('rechaza un archivo con otro contenido (integrity) y no lo guarda', async () => {
    const { deps, clipsOf, clips } = setup();
    const clip = clipsOf[0]!;
    clips.set(clip.file, bytes(1000, 9)); // mismo tamaño, otro contenido
    expect(await saveClip(clip, deps)).toBe('integrity');
    expect(await isClipSaved(clip.file, deps)).toBe(false);
  });

  it('rechaza un archivo truncado (integrity)', async () => {
    const { deps, clipsOf, clips } = setup();
    const clip = clipsOf[0]!;
    clips.set(clip.file, bytes(400, 1));
    expect(await saveClip(clip, deps)).toBe('integrity');
  });

  it('un servidor que no responde se corta a los 20 s (aquí 30 ms) y cuenta como network', async () => {
    const { deps, clipsOf } = setup();
    const hanging = ((_url: RequestInfo | URL, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => init?.signal?.addEventListener('abort', () => reject(init.signal?.reason)))) as typeof fetch;
    expect(await saveClip(clipsOf[0]!, { ...deps, fetch: hanging, timeoutMs: 30 })).toBe('network');
    expect(await isClipSaved(clipsOf[0]!.file, deps)).toBe(false);
  });

  it('pasa una señal de aborto a la petición (por defecto de 20 s)', async () => {
    const { deps, clipsOf } = setup();
    let signal: AbortSignal | null | undefined;
    const spy = ((url: RequestInfo | URL, init?: RequestInit) => ((signal = init?.signal), deps.fetch(url, init))) as typeof fetch;
    await saveClip(clipsOf[0]!, { ...deps, fetch: spy });
    expect(signal).toBeInstanceOf(AbortSignal);
  });

  it('rechaza (integrity) un Content-Length que no es el del manifiesto sin leer el cuerpo', async () => {
    const { deps, clipsOf, clips } = setup();
    const clip = clipsOf[0]!;
    let cancelled = false;
    const body = new ReadableStream<Uint8Array>({ pull: (c) => (c.enqueue(clips.get(clip.file)!), c.close()), cancel: () => void (cancelled = true) });
    const lying = (async () => new Response(body, { status: 200, headers: { 'Content-Type': 'video/mp4', 'Content-Length': String(clip.bytes * 50) } })) as typeof fetch;
    expect(await saveClip(clip, { ...deps, fetch: lying })).toBe('integrity');
    // El cuerpo se descarta sin leerlo (un `pull` inicial lo precarga el propio ReadableStream, por eso se mira la cancelación).
    expect(cancelled).toBe(true);
  });

  it('rechaza (integrity) un content-type que no es video/mp4 sin leer el cuerpo', async () => {
    const { deps, clipsOf, clips } = setup();
    const clip = clipsOf[0]!;
    const html = (async () => new Response(new Uint8Array(clips.get(clip.file)!), { status: 200, headers: { 'Content-Type': 'text/html', 'Content-Length': String(clip.bytes) } })) as typeof fetch;
    expect(await saveClip(clip, { ...deps, fetch: html })).toBe('integrity');
  });

  it('corta la lectura si el cuerpo supera lo declarado en el manifiesto (integrity)', async () => {
    const { deps, clipsOf } = setup();
    const clip = clipsOf[0]!;
    let pulled = 0;
    const endless = new ReadableStream<Uint8Array>({ pull: (c) => (pulled++, c.enqueue(new Uint8Array(clip.bytes).fill(1))) });
    const huge = (async () => new Response(endless, { status: 200, headers: { 'Content-Type': 'video/mp4' } })) as typeof fetch;
    expect(await saveClip(clip, { ...deps, fetch: huge })).toBe('integrity');
    expect(pulled).toBeLessThan(10);
  });

  it('dos guardados a la vez del mismo archivo hacen una sola descarga', async () => {
    const { deps, clipsOf } = setup();
    let calls = 0;
    const counting = { ...deps, fetch: ((...args: Parameters<typeof fetch>) => (calls++, deps.fetch(...args))) as typeof fetch };
    const [a, b] = await Promise.all([saveClip(clipsOf[0]!, counting), saveClip(clipsOf[0]!, counting)]);
    expect([a, b]).toEqual(['saved', 'saved']);
    expect(calls).toBe(1);
  });

  it('devuelve network si la red falla o responde distinto de 200', async () => {
    const { deps, clipsOf, manifest } = setup();
    const clip = clipsOf[0]!;
    expect(await saveClip(clip, { ...deps, fetch: (async () => { throw new TypeError('offline'); }) as typeof fetch })).toBe('network');
    expect(await saveClip(clip, { ...deps, fetch: (async () => new Response('x', { status: 206 })) as typeof fetch })).toBe('network');
    expect(await saveClip(clip, { ...deps, fetch: (async () => new Response('x', { status: 500 })) as typeof fetch })).toBe('network');
    expect(manifest.items).toHaveLength(1);
  });

  it('devuelve quota si el almacenamiento lanza QuotaExceededError', async () => {
    const { deps, clipsOf } = setup([{ nameEn: 'Bench Press', clip: bytes(1000, 1) }], { quotaBytes: 10 });
    expect(await saveClip(clipsOf[0]!, deps)).toBe('quota');
    expect(await isClipSaved(clipsOf[0]!.file, deps)).toBe(false);
  });

  it('devuelve quota si un solo clip ya supera el tope de la caché', async () => {
    const { deps, clipsOf } = setup([{ nameEn: 'Bench Press', clip: bytes(1000, 1) }], { maxBytes: 500 });
    expect(await saveClip(clipsOf[0]!, deps)).toBe('quota');
  });

  it('al pasar el tope desaloja primero el más antiguo (FIFO) y nunca el que se guarda', async () => {
    const { deps, clipsOf } = setup(
      [
        { nameEn: 'Squat', clip: bytes(1000, 1) },
        { nameEn: 'Deadlift', clip: bytes(1000, 2) },
        { nameEn: 'Row', clip: bytes(1000, 3) },
      ],
      { maxBytes: 2500 },
    );
    const [a, b, c] = clipsOf as [typeof clipsOf[0], typeof clipsOf[0], typeof clipsOf[0]];
    expect(await saveClip(a!, deps)).toBe('saved');
    expect(await saveClip(b!, deps)).toBe('saved');
    expect(await saveClip(c!, deps)).toBe('saved');
    expect(await isClipSaved(a!.file, deps)).toBe(false);
    expect(await isClipSaved(b!.file, deps)).toBe(true);
    expect(await isClipSaved(c!.file, deps)).toBe(true);
  });
});

describe('removeClip, mediaUsage y clearMedia', () => {
  it('quitar un clip lo borra de la caché', async () => {
    const { deps, clipsOf } = setup();
    await saveClip(clipsOf[0]!, deps);
    await removeClip(clipsOf[0]!.file, deps);
    expect(await isClipSaved(clipsOf[0]!.file, deps)).toBe(false);
  });

  it('el uso cuenta ejercicios con algo guardado y sus bytes según el manifiesto, sumando las dos cachés', async () => {
    const { deps, clipsOf, manifest, fake } = setup([
      { nameEn: 'Squat', clip: bytes(1000, 1) },
      { nameEn: 'Row' },
      { nameEn: 'Curl' },
    ]);
    expect(await mediaUsage(manifest, deps)).toEqual({ exercises: 0, bytes: 0 });
    await saveClip(clipsOf[0]!, deps);
    const rowPose = manifest.items[1]!.files[0]!;
    await (await fake.caches.open(IMAGE_CACHE)).put(mediaUrl(rowPose.file), new Response('x', { headers: { 'Content-Length': '1' } }));
    expect(await mediaUsage(manifest, deps)).toEqual({ exercises: 2, bytes: clipsOf[0]!.bytes + rowPose.bytes });
  });

  it('borrar demostraciones vacía las dos cachés y devuelve los bytes liberados', async () => {
    const { deps, clipsOf, manifest, fake } = setup();
    await saveClip(clipsOf[0]!, deps);
    await (await fake.caches.open(IMAGE_CACHE)).put(mediaUrl(manifest.items[0]!.files[0]!.file), new Response('x'));
    const freed = await clearMedia(manifest, deps);
    expect(freed).toBe(clipsOf[0]!.bytes + manifest.items[0]!.files[0]!.bytes);
    expect(fake.stores.has(CLIP_CACHE)).toBe(false);
    expect(fake.stores.has(IMAGE_CACHE)).toBe(false);
    expect(await mediaUsage(manifest, deps)).toEqual({ exercises: 0, bytes: 0 });
  });
});

describe('pruneMedia', () => {
  it('borra de las dos cachés lo que ya no está activo y conserva lo activo', async () => {
    const { deps, clipsOf, manifest, fake } = setup([{ nameEn: 'Squat', clip: bytes(1000, 1) }, { nameEn: 'Row', clip: bytes(1000, 2) }]);
    await saveClip(clipsOf[0]!, deps);
    await saveClip(clipsOf[1]!, deps);
    const imageCache = await fake.caches.open(IMAGE_CACHE);
    const keep = manifest.items[0]!.files[0]!.file;
    await imageCache.put(mediaUrl(keep), new Response('a'));
    await imageCache.put(mediaUrl('retirado.aaaaaaaaaaaa.png'), new Response('b'));
    await pruneMedia(new Set([keep, clipsOf[0]!.file]), deps);
    expect(await isClipSaved(clipsOf[0]!.file, deps)).toBe(true);
    expect(await isClipSaved(clipsOf[1]!.file, deps)).toBe(false);
    expect(await imageCache.match(mediaUrl(keep))).toBeDefined();
    expect(await imageCache.match(mediaUrl('retirado.aaaaaaaaaaaa.png'))).toBeUndefined();
  });

  it('no crea cachés que no existen', async () => {
    const { deps, fake } = setup();
    await pruneMedia(new Set(), deps);
    expect(fake.stores.size).toBe(0);
  });
});

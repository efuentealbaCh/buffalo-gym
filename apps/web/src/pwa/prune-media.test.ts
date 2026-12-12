import { afterEach, describe, expect, it, vi } from 'vitest';
import { setManifestSource } from '../features/execution/manifest.ts';
import { CLIP_CACHE, IMAGE_CACHE, mediaUrl } from '../features/execution/media-cache.ts';
import { fakeCaches, makeManifest } from '../features/execution/test-utils.ts';
import { pruneStoredMedia } from './prune-media.ts';

afterEach(() => {
  setManifestSource(null);
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function seed() {
  const { manifest } = makeManifest([{ nameEn: 'Bench Press' }, { nameEn: 'Old Press', status: 'retired' }]);
  const fake = fakeCaches();
  vi.stubGlobal('caches', fake.caches);
  const images = await fake.caches.open(IMAGE_CACHE);
  const active = manifest.items[0]!.files[0]!.file;
  const retired = manifest.items[1]!.files[0]!.file;
  await images.put(mediaUrl(active), new Response('a'));
  await images.put(mediaUrl(retired), new Response('b'));
  return { manifest, images, active, retired, fake };
}

describe('poda de medios al arrancar (retiro, ADR 0014)', () => {
  it('borra de las cachés lo que el manifiesto ya no tiene activo', async () => {
    const { manifest, images, active, retired } = await seed();
    setManifestSource(async () => manifest);
    await pruneStoredMedia();
    expect(await images.match(mediaUrl(active))).toBeDefined();
    expect(await images.match(mediaUrl(retired))).toBeUndefined();
  });

  it('con un manifiesto inválido no borra nada (no se sabe qué está activo)', async () => {
    const { images, active, retired } = await seed();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    setManifestSource(async () => ({ roto: true }));
    await pruneStoredMedia();
    expect(await images.match(mediaUrl(active))).toBeDefined();
    expect(await images.match(mediaUrl(retired))).toBeDefined();
  });

  it('en un build sin manifiesto vacía lo que había (todo quedó sin activar)', async () => {
    const { images, active, fake } = await seed();
    await pruneStoredMedia();
    expect(await images.match(mediaUrl(active))).toBeUndefined();
    expect(fake.stores.has(CLIP_CACHE)).toBe(false);
  });

  it('sin Cache API no hace nada ni falla', async () => {
    vi.stubGlobal('caches', undefined);
    await expect(pruneStoredMedia()).resolves.toBeUndefined();
  });
});

import { webcrypto } from 'node:crypto';
import { vi } from 'vitest';
import { type DemoMedia, demoMediaOf } from './availability.ts';
import { fakeCaches, fakeFetch, makeManifest } from './test-utils.ts';

/** `matchMedia` falso: solo responde a `prefers-reduced-motion` y al ancho. */
export function stubMatchMedia({ reduced = false, wide = false }: { reduced?: boolean; wide?: boolean } = {}) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('prefers-reduced-motion') ? reduced : query.includes('min-width') ? wide : false,
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
}

export function stubOnline(online: boolean) {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(online);
}

/** Medios sintéticos + `caches`, `fetch` y `crypto` falsos instalados como globales. */
export function setupMedia(options: { withClip?: boolean; quotaBytes?: number; license?: 'CC BY-SA 4.0' | 'CC BY 4.0' | 'Public domain' } = {}) {
  const clip = new Uint8Array(1500).fill(7);
  const { manifest, clips } = makeManifest([{ nameEn: 'Bench Press', ...(options.withClip ? { clip } : {}), ...(options.license ? { licenseName: options.license } : {}) }]);
  const fake = fakeCaches(options.quotaBytes === undefined ? {} : { quotaBytes: options.quotaBytes });
  const fetchSpy = vi.fn(fakeFetch(clips));
  vi.stubGlobal('caches', fake.caches);
  vi.stubGlobal('fetch', fetchSpy);
  vi.stubGlobal('crypto', webcrypto);
  const media = demoMediaOf(manifest, 'Bench Press') as DemoMedia;
  return { manifest, media, fake, fetchSpy, clips };
}

/** jsdom no implementa la reproducción: se sustituye por espías. */
export function stubMediaElement() {
  const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(async function (this: HTMLMediaElement) {
    this.dispatchEvent(new Event('play'));
  });
  const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function (this: HTMLMediaElement) {
    this.dispatchEvent(new Event('pause'));
  });
  return { play, pause };
}

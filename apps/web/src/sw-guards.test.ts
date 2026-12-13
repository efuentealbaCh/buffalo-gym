import { describe, expect, it } from 'vitest';
import { imageOnlyCacheWillUpdate } from '../sw-guards.ts';

const respond = (type: string | null) => new Response('x', { status: 200, headers: type === null ? {} : { 'Content-Type': type } });

describe('guarda de la caché de imágenes del service worker (S-01)', () => {
  it('deja guardar respuestas image/*', async () => {
    const ok = respond('image/png');
    expect(await imageOnlyCacheWillUpdate({ response: ok })).toBe(ok);
    const webp = respond('Image/WebP; charset=binary');
    expect(await imageOnlyCacheWillUpdate({ response: webp })).toBe(webp);
  });

  it('rechaza lo que no es imagen: HTML (fallback de la SPA), JSON, texto o sin Content-Type', async () => {
    for (const type of ['text/html; charset=utf-8', 'application/json', 'text/plain', 'video/mp4', null]) {
      expect(await imageOnlyCacheWillUpdate({ response: respond(type) })).toBeNull();
    }
  });

  it('es autocontenida: el service worker la recibe serializada, sin el resto del módulo', async () => {
    const rebuilt = new Function(`return (${imageOnlyCacheWillUpdate.toString()})`)() as typeof imageOnlyCacheWillUpdate;
    expect(await rebuilt({ response: respond('text/html') })).toBeNull();
    const png = respond('image/png');
    expect(await rebuilt({ response: png })).toBe(png);
  });
});

import { type Locator, type Page, expect } from '@playwright/test';
import { createOwner } from '../helpers';

export const BENCH = 'Press de banca con barra';
export const PUSHUP = 'Flexiones';
export const SQUAT = 'Sentadilla con barra';
export const PULLUP = 'Dominadas';
export const TREADMILL = 'Trote en cinta';
export const CURL = 'Curl de bíceps con mancuernas';

export const IMG_CACHE = 'exercise-media-img-v1';
export const CLIP_CACHE = 'exercise-media-clip-v1';

/** Cuenta nueva y service worker al mando de la página (los medios pasan por él). */
export async function bootApp(page: Page) {
  await createOwner(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);
}

export async function openFicha(page: Page, name: string) {
  await page.getByRole('link', { name: 'Ejercicios' }).click();
  await page.getByRole('searchbox', { name: 'Buscar ejercicio' }).fill(name);
  await page.getByRole('link', { name: new RegExp(name, 'u') }).first().click();
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
}

export async function createRoutine(page: Page, names: string[], routine = 'Empuje') {
  await page.getByRole('link', { name: 'Rutinas' }).click();
  await page.getByRole('link', { name: 'Crear mi primera rutina' }).click();
  await page.getByLabel('Nombre de la rutina').fill(routine);
  for (const name of names) {
    await page.getByRole('button', { name: 'Agregar ejercicio' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('searchbox').fill(name);
    await dialog.getByRole('button', { name: new RegExp(name, 'u') }).click();
  }
}

export async function saveRoutine(page: Page) {
  await page.getByRole('button', { name: 'Guardar rutina' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Rutinas' })).toBeVisible();
}

/** Rutas (pathname) guardadas en una caché; vacío si la caché no existe. */
export async function cachedPaths(page: Page, cacheName: string): Promise<string[]> {
  return page.evaluate(async (name) => {
    if (!(await caches.has(name))) return [];
    return (await (await caches.open(name)).keys()).map((request) => new URL(request.url).pathname).sort();
  }, cacheName);
}

export const sheetOf = (page: Page): Locator => page.getByRole('dialog', { name: 'Cómo se hace' });
export const viewButton = (page: Page, exercise: string): Locator => page.getByRole('button', { name: `Ver ejecución: ${exercise}` });
export const isMobile = (projectName: string) => projectName === 'movil';

/** Cierra el hueco entre «el manifiesto ya cargó» y «el botón ya se pintó» antes de afirmar que algo NO está. */
export async function settle(page: Page) {
  await page.evaluate(() => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
}

export async function openSheet(page: Page, exercise: string): Promise<Locator> {
  await viewButton(page, exercise).click();
  const sheet = sheetOf(page);
  await expect(sheet).toBeVisible();
  return sheet;
}

/** Peticiones a otro origen que la app (ninguna debe salir: NF-23). */
export function watchExternal(page: Page, origin: string): string[] {
  const outside: string[] = [];
  page.on('request', (request) => {
    const url = request.url();
    if (/^https?:/u.test(url) && !url.startsWith(origin)) outside.push(url);
  });
  return outside;
}

/** Nombre → bytes de cada entrada de una caché según su `Content-Length`. */
export async function cacheBytes(page: Page, cacheName: string): Promise<number> {
  return page.evaluate(async (name) => {
    if (!(await caches.has(name))) return 0;
    const cache = await caches.open(name);
    let total = 0;
    for (const request of await cache.keys()) total += Number((await cache.match(request))?.headers.get('Content-Length') ?? 0);
    return total;
  }, cacheName);
}

/** Estado del <video> del escenario. */
export async function videoState(page: Page) {
  return page.evaluate(() => {
    const video = document.querySelector<HTMLVideoElement>('dialog video, [role="dialog"] video');
    if (!video) return null;
    return { paused: video.paused, ended: video.ended, loop: video.loop, readyState: video.readyState, error: video.error?.code ?? null, duration: video.duration, time: video.currentTime, hidden: video.hidden, muted: video.muted };
  });
}

export async function settingsOpen(page: Page) {
  await page.getByRole('link', { name: 'Hoy' }).click();
  await page.getByRole('link', { name: /Cuenta/u }).click();
}

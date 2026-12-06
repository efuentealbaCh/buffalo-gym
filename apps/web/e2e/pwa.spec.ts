import { expect, test } from '@playwright/test';
import { createOwner, watchConsole } from './helpers';

test('manifest instalable: íconos any y maskable, standalone y colores de marca', async ({ page, request }) => {
  await page.goto('/ingresar');
  const href = await page.locator('link[rel="manifest"]').getAttribute('href');
  const manifest = await (await request.get(href ?? '')).json();
  expect(manifest).toMatchObject({ name: 'Buffalo Gym', display: 'standalone', theme_color: '#1A1412', background_color: '#1A1412', lang: 'es-CL', start_url: '/' });
  const purposes = manifest.icons.map((i: { purpose: string; sizes: string }) => `${i.purpose}:${i.sizes}`);
  expect(purposes).toEqual(expect.arrayContaining(['any:192x192', 'any:512x512', 'maskable:512x512']));
  for (const icon of manifest.icons as { src: string }[]) {
    const res = await request.get(icon.src);
    expect(res.status(), icon.src).toBe(200);
    expect(res.headers()['content-type']).toContain('image/png');
  }
  expect(await page.locator('link[rel="apple-touch-icon"]').getAttribute('href')).toBe('/icons/apple-touch-icon-180.png');
  const sizes = await page.locator('link[rel="icon"]').evaluateAll((els) => els.map((e) => e.getAttribute('sizes') ?? 'svg'));
  expect(sizes).toEqual(expect.arrayContaining(['16x16', '32x32', 'svg']));
});

test('el service worker se registra y la app abre sin red tras el primer ingreso (shell precacheado)', async ({ page, context }) => {
  const problems = watchConsole(page);
  await createOwner(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
  // El SW toma el control en la siguiente carga.
  await page.reload();
  await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Hola, Dueña' })).toBeVisible();
  await page.goto('/legal/terminos');
  await expect(page.getByRole('heading', { level: 1, name: 'Términos de uso' })).toBeVisible();
  await context.setOffline(false);
  expect(problems.filter((p) => !p.includes('Failed to load resource')).join('\n')).toBe('');
});

test('/api/* no se guarda en la caché del service worker', async ({ page }) => {
  await createOwner(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  const cached = await page.evaluate(async () => {
    const urls: string[] = [];
    for (const name of await caches.keys()) for (const req of await (await caches.open(name)).keys()) urls.push(new URL(req.url).pathname);
    return urls;
  });
  expect(cached.length).toBeGreaterThan(10);
  expect(cached.some((u) => u.startsWith('/api/'))).toBe(false);
  expect(cached).toContain('/icons/icon-192.png');
});

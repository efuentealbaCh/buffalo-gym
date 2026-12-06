import { expect, test } from '@playwright/test';
import { createOwner } from './helpers';

test('oscuro por defecto, y claro / sistema persisten al recargar sin parpadeo', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/ingresar');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

  await createOwner(page);
  await page.getByRole('link', { name: 'Cuenta y ajustes' }).click();
  await page.getByRole('radio', { name: 'Claro' }).check();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#F6F1E8');

  // Antes del primer pintado: el script de tema corre antes que el módulo de la app.
  await page.reload();
  expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe('light');

  await page.getByRole('radio', { name: 'Seguir al sistema' }).check();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('html')).toHaveAttribute('data-theme-pref', 'system');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme-pref', 'system');
});

test('el contraste de texto, primario y foco cumple en ambos temas (colores calculados del navegador)', async ({ page }) => {
  await page.goto('/ingresar');
  for (const theme of ['dark', 'light']) {
    await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
    const ratios = await page.evaluate(() => {
      const css = getComputedStyle(document.documentElement);
      const parse = (v: string) => {
        const c = document.createElement('canvas').getContext('2d')!;
        c.fillStyle = v.trim();
        c.fillRect(0, 0, 1, 1);
        const d = c.getImageData(0, 0, 1, 1).data;
        return [d[0]!, d[1]!, d[2]!];
      };
      const lum = ([r, g, b]: number[]) => {
        const f = (x: number) => { const s = x / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
        return 0.2126 * f(r!) + 0.7152 * f(g!) + 0.0722 * f(b!);
      };
      const ratio = (a: string, b: string) => { const [l1, l2] = [lum(parse(css.getPropertyValue(a))), lum(parse(css.getPropertyValue(b)))]; return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); };
      return { text: ratio('--text', '--bg'), muted: ratio('--muted', '--surface'), primary: ratio('--primary', '--bg'), onPrimary: ratio('--on-primary', '--primary'), danger: ratio('--danger', '--surface'), focus: ratio('--focus', '--bg'), border: ratio('--border', '--surface') };
    });
    expect(ratios.text, theme).toBeGreaterThanOrEqual(4.5);
    expect(ratios.muted, theme).toBeGreaterThanOrEqual(4.5);
    expect(ratios.primary, theme).toBeGreaterThanOrEqual(4.5);
    expect(ratios.onPrimary, theme).toBeGreaterThanOrEqual(4.5);
    expect(ratios.danger, theme).toBeGreaterThanOrEqual(4.5);
    expect(ratios.focus, theme).toBeGreaterThanOrEqual(3);
    expect(ratios.border, theme).toBeGreaterThanOrEqual(3);
  }
});

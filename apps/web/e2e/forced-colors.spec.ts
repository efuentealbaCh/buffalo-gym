import type { Locator, Page } from '@playwright/test';
import { activatedLibrarySource } from './execution/animation-library';
import { DEFAULT_ITEMS, expect, test } from './execution/fixture';
import { BENCH, bootApp, openFicha, openSheet } from './execution/helpers';

// WCAG 1.4.11: en colores forzados la opción elegida de un control segmentado se ve con Highlight/HighlightText.

test.use({ demoOptions: { items: DEFAULT_ITEMS, animationSource: activatedLibrarySource() } });

const paint = (el: Locator) => el.evaluate((node) => `${getComputedStyle(node).backgroundColor} ${getComputedStyle(node).color}`);
/** Colores del sistema resueltos por el navegador, en el mismo formato que `paint`. */
const highlight = (page: Page) =>
  page.evaluate(() => {
    const probe = document.body.appendChild(document.createElement('div'));
    probe.style.cssText = 'forced-color-adjust:none;background:Highlight;color:HighlightText';
    const value = `${getComputedStyle(probe).backgroundColor} ${getComputedStyle(probe).color}`;
    probe.remove();
    return value;
  });

async function expectMarked(page: Page, selected: Locator, other: Locator) {
  const system = await highlight(page);
  await expect.poll(() => paint(selected)).toBe(system);
  expect(await paint(other)).not.toBe(system);
}

test('colores forzados: se distingue la pestaña y la velocidad elegidas', async ({ page, demo: _demo, isMobile }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await bootApp(page);
  await openFicha(page, BENCH);
  const sheet = await openSheet(page, BENCH);
  const run = sheet.getByRole('tab', { name: 'Ejecución' });
  const tips = sheet.getByRole('tab', { name: 'Consejos' });
  const half = sheet.getByRole('button', { name: '0,5×, velocidad media' });
  const one = sheet.getByRole('button', { name: /^1×/u });

  await expectMarked(page, one, half);
  await half.click();
  await expectMarked(page, half, one);

  // Las pestañas solo existen en la hoja estrecha; en escritorio son dos columnas.
  if (!isMobile) return await expect(sheet.getByRole('tab')).toHaveCount(0);
  await expectMarked(page, run, tips);
  await tips.click();
  await expectMarked(page, tips, run);
});

test('colores forzados con movimiento reducido: se distingue la posición elegida', async ({ page, demo: _demo }) => {
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
  await bootApp(page);
  await openFicha(page, BENCH);
  const sheet = await openSheet(page, BENCH);
  const positions = sheet.getByRole('group', { name: 'Ver posición' }).getByRole('button');

  await expectMarked(page, positions.nth(0), positions.nth(1));
  await positions.nth(1).click();
  await expectMarked(page, positions.nth(1), positions.nth(0));
});

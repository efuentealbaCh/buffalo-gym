import { expect, test } from '@playwright/test';
import { createOwner, expectNoHorizontalScroll, watchConsole } from './helpers';

// Ficha visual (CA-86, CA-93, CA-95, CA-96, CA-97, CA-101): el mapa y los consejos viven en el paquete y en
// IndexedDB, así que la ficha funciona sin conexión. `vite preview` aplica la CSP de producción: cualquier
// estilo en línea del SVG sería una violación que `watchConsole` recoge.
test('la ficha muestra el mapa y los consejos sin conexión, a 360 px y en los dos temas', async ({ page, context }) => {
  const problems = watchConsole(page);
  await createOwner(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);

  await page.getByRole('link', { name: 'Ejercicios' }).click();
  await expect(page.getByText('18 ejercicios')).toBeVisible();
  await context.setOffline(true);

  await page.getByRole('searchbox', { name: 'Buscar ejercicio' }).fill('Press de banca');
  await page.getByRole('link', { name: /Press de banca con barra/u }).click();

  await expect(page.getByRole('heading', { level: 2, name: 'Músculos que trabaja' })).toBeVisible();
  await expect(page.getByText('Vista frontal')).toBeVisible();
  await expect(page.getByText('Vista posterior')).toBeVisible();
  await expect(page.getByRole('img', { name: 'Press de banca con barra. Principal: Pectoral; Secundarios: Tríceps y Deltoides anterior.' })).toBeVisible();
  await expect(page.locator('svg.mm-f g[data-region="pectoral-upper"][data-state="primary"]')).toHaveCount(1);
  await expect(page.locator('svg.mm-p g[data-region="triceps"][data-state="secondary"]')).toHaveCount(1);
  await expect(page.getByRole('heading', { level: 3, name: 'Respiración' })).toBeVisible();
  await expect(page.getByText('Consejos orientativos. No reemplazan la guía de un profesional.')).toBeVisible();

  // El relleno sólido del principal y la trama del secundario se ven (la trama viene de CSS, no de un <style> en línea).
  const fills = await page.evaluate(() => ({
    primary: getComputedStyle(document.querySelector('svg.mm-f g[data-region="pectoral-upper"]') as Element).fill,
    secondary: getComputedStyle(document.querySelector('svg.mm-p g[data-region="triceps"]') as Element).fill,
    none: getComputedStyle(document.querySelector('svg.mm-p g[data-region="lats"]') as Element).fill,
  }));
  expect(fills.secondary).toContain('url(');
  expect(fills.primary).not.toBe(fills.none);

  for (const theme of ['dark', 'light']) {
    await page.evaluate((value) => document.documentElement.setAttribute('data-theme', value), theme);
    for (const width of [360, 412]) {
      await page.setViewportSize({ width, height: 800 });
      await expectNoHorizontalScroll(page);
    }
  }

  // Un ejercicio sin consejos (CA-101) y uno sin región que marcar (CA-89).
  await page.goBack();
  await page.getByRole('searchbox', { name: 'Buscar ejercicio' }).fill('Trote');
  await page.getByRole('link', { name: /Trote en cinta/u }).click();
  await expect(page.getByText('Sin zona que marcar')).toBeVisible();
  await expect(page.locator('svg.mm')).toHaveCount(0);
  await expect(page.getByText('Aún no hay consejos de técnica para este ejercicio.')).toBeVisible();

  expect(problems).toEqual([]);
});

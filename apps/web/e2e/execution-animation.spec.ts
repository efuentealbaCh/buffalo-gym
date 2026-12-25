import type { Locator, Page } from '@playwright/test';
import { activatedLibrarySource } from './execution/animation-library';
import { DEFAULT_ITEMS, expect, test } from './execution/fixture';
import { BENCH, CURL, PULLUP, bootApp, openFicha, openSheet, settle, sheetOf, viewButton, watchExternal } from './execution/helpers';
import { watchConsole } from './helpers';

// Animaciones propias (ADR 0016 D6). Hoy todas están en `draft`: la suite sirve el chunk de la biblioteca con los patrones
// reales y dos ejercicios activados (e2e/execution/animation-library.ts). Build, CSP y service worker son los de producción.
// La galería `/dev/animaciones` solo existe en desarrollo: aquí se comprueba que producción la redirige.

test.use({ demoOptions: { items: DEFAULT_ITEMS, animationSource: activatedLibrarySource() } });

/** Violaciones de CSP anotadas en la propia página (además de los errores de consola). */
async function watchCsp(page: Page) {
  const violations: string[] = [];
  await page.exposeFunction('reportCspViolation', (detail: string) => violations.push(detail));
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (event) => {
      void (window as unknown as { reportCspViolation: (d: string) => void }).reportCspViolation(`${event.violatedDirective} ${event.blockedURI}`);
    });
  });
  return violations;
}

const stageOf = (sheet: Locator) => sheet.getByRole('img', { name: /^Animación de /u });
/** Todo lo que el reproductor puede reescribir: la marca del SVG ya montado. */
const pose = (sheet: Locator) => stageOf(sheet).locator('svg.an').evaluate((svg) => svg.outerHTML);
const moves = async (sheet: Locator) => {
  const before = await pose(sheet);
  await expect.poll(() => pose(sheet), { intervals: [100] }).not.toBe(before);
};
/** Comprueba que en 700 ms no cambia ningún atributo. */
const staysStill = async (page: Page, sheet: Locator) => {
  await settle(page);
  const before = await pose(sheet);
  await page.waitForTimeout(700);
  expect(await pose(sheet)).toBe(before);
};

async function openAnimation(page: Page, exercise: string) {
  await openFicha(page, exercise);
  const sheet = await openSheet(page, exercise);
  await expect(stageOf(sheet).locator('svg.an')).toBeVisible();
  return sheet;
}

test.describe('animación propia', () => {
  test('el póster es SVG, la hoja reproduce la figura con nombre accesible y gana a los medios de terceros', async ({ page, demo }) => {
    const problems = watchConsole(page);
    const csp = await watchCsp(page);
    const outside = watchExternal(page, demo.url);
    await bootApp(page);
    await openFicha(page, BENCH);
    const poster = viewButton(page, BENCH);
    await expect(poster.locator('svg.an')).toBeVisible();
    await expect(poster.locator('img')).toHaveCount(0);

    const sheet = await openSheet(page, BENCH);
    const stage = sheet.getByRole('img', { name: new RegExp(`^Animación de ${BENCH}\\. Figura`, 'u') });
    await expect(stage.locator('svg.an')).toBeVisible();
    await expect(stage.locator('svg.an [data-k]').first()).toBeAttached();
    await moves(sheet);
    await expect(sheet.locator('video, img.exec-media')).toHaveCount(0);
    await expect(sheet.getByRole('button', { name: /Descargar/u })).toHaveCount(0);

    await page.keyboard.press('Escape');
    await expect(sheetOf(page)).toHaveCount(0);
    await expect(poster).toBeFocused();
    expect(demo.animationServed()).toBeGreaterThan(0);
    expect(demo.mediaRequests).toEqual([]);
    expect(outside).toEqual([]);
    expect(csp).toEqual([]);
    expect(problems).toEqual([]);
  });

  test('Pausar congela, Reanudar sigue, y con reloj controlado Reiniciar vuelve al inicio y 0,5× tarda el doble', async ({ page }) => {
    const problems = watchConsole(page);
    const csp = await watchCsp(page);
    await page.clock.install();
    await bootApp(page);
    const sheet = await openAnimation(page, BENCH);
    await moves(sheet);

    await sheet.getByRole('button', { name: 'Pausar' }).click();
    await expect(sheet.getByRole('button', { name: 'Reanudar' })).toBeVisible();
    await staysStill(page, sheet);
    await sheet.getByRole('button', { name: 'Reanudar' }).click();
    await moves(sheet);

    // El reloj falso sigue corriendo entre la lectura y la pausa: con un margen corto, una máquina cargada deja el destino
    // en el pasado y `pauseAt` falla. El salto adelante no importa: cada medida empieza con «Reiniciar».
    await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 60_000);
    const restart = sheet.getByRole('button', { name: 'Reiniciar' });
    /** Reinicia (en el instante 0 exacto), avanza `ms` de reloj falso y devuelve el dibujo. */
    const poseAfter = async (ms: number) => {
      await restart.click();
      const start = await pose(sheet);
      await page.clock.runFor(ms);
      return { start, end: await pose(sheet) };
    };
    const first = await poseAfter(1200);
    const again = await poseAfter(1200);
    expect(again.start).toBe(first.start);
    expect(first.end).not.toBe(first.start);

    await sheet.getByRole('button', { name: '0,5×, velocidad media' }).click();
    await expect(sheet.getByRole('button', { name: '0,5×, velocidad media' })).toHaveAttribute('aria-pressed', 'true');
    const half = await poseAfter(2400);
    const halfEarly = await poseAfter(1200);
    expect(half.start).toBe(first.start);
    expect(halfEarly.end).not.toBe(first.end);
    // Los cuadros caen cada 16 ms: se compara número a número con tolerancia.
    const numbers = (html: string) => (html.match(/-?\d+(?:\.\d+)?/gu) ?? []).map(Number);
    const a = numbers(first.end);
    const b = numbers(half.end);
    expect(b.length).toBe(a.length);
    expect(Math.max(...a.map((value, i) => Math.abs(value - b[i]!)))).toBeLessThan(1.5);
    expect(csp).toEqual([]);
    expect(problems).toEqual([]);
  });

  test('con movimiento reducido no arranca, el selector cambia la posición y «Reproducir» hace un solo ciclo', async ({ page }) => {
    const problems = watchConsole(page);
    const csp = await watchCsp(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await bootApp(page);
    const sheet = await openAnimation(page, BENCH);

    await expect(sheet.getByRole('button', { name: 'Pausar' })).toHaveCount(0);
    const one = sheet.getByRole('button', { name: /^Posición 1 de \d$/u });
    await expect(one).toHaveAttribute('aria-pressed', 'true');
    await staysStill(page, sheet);
    const poster = await pose(sheet);

    await sheet.getByRole('button', { name: /^Posición 2 de \d$/u }).click();
    expect(await pose(sheet)).not.toBe(poster);
    await staysStill(page, sheet);
    await one.click();
    expect(await pose(sheet)).toBe(poster);

    await sheet.getByRole('button', { name: 'Reproducir' }).click();
    await moves(sheet);
    // Un ciclo (≤ 6 s) y se detiene en el póster.
    await expect(sheet.getByRole('button', { name: 'Reproducir' })).toBeVisible();
    expect(await pose(sheet)).toBe(poster);
    await staysStill(page, sheet);
    expect(csp).toEqual([]);
    expect(problems).toEqual([]);
  });

  test('en claro y en oscuro la figura se pinta con colores distintos del escenario', async ({ page }, testInfo) => {
    const problems = watchConsole(page);
    const csp = await watchCsp(page);
    await bootApp(page);
    const sheet = await openAnimation(page, BENCH);
    await sheet.getByRole('button', { name: 'Pausar' }).click();

    const paint = async (theme: 'light' | 'dark') => {
      await page.evaluate((value) => {
        document.documentElement.dataset.theme = value;
      }, theme);
      const colors = await stageOf(sheet).evaluate((stage) => ({
        stage: getComputedStyle(stage).backgroundColor,
        skin: getComputedStyle(stage.querySelector('svg.an .an-skin')!).fill,
        muscle: getComputedStyle(stage.querySelector('svg.an .an-m1')!).fill,
      }));
      await testInfo.attach(`hoja-${theme}`, { body: await sheetOf(page).screenshot(), contentType: 'image/png' });
      return colors;
    };
    const dark = await paint('dark');
    const light = await paint('light');
    for (const colors of [dark, light]) {
      for (const value of Object.values(colors)) expect(value).toMatch(/^(rgb|color|oklch|#)/u);
      expect(colors.skin).not.toBe(colors.stage);
      expect(colors.muscle).not.toBe(colors.stage);
      expect(colors.muscle).not.toBe(colors.skin);
    }
    expect(light.stage).not.toBe(dark.stage);
    expect(csp).toEqual([]);
    expect(problems).toEqual([]);
  });

  test('vista frontal (dominadas): la figura de frente se mueve', async ({ page }) => {
    const problems = watchConsole(page);
    const csp = await watchCsp(page);
    await bootApp(page);
    const sheet = await openAnimation(page, PULLUP);
    await expect(sheet.getByRole('img', { name: new RegExp(`^Animación de ${PULLUP}\\.`, 'u') })).toBeVisible();
    await moves(sheet);
    expect(csp).toEqual([]);
    expect(problems).toEqual([]);
  });

  test('sin conexión, un ejercicio nunca abierto reproduce la animación (CA-121)', async ({ page, context, demo }) => {
    const problems = watchConsole(page);
    await bootApp(page);
    await openFicha(page, BENCH);
    await expect(viewButton(page, BENCH).locator('svg.an')).toBeVisible();
    await context.setOffline(true);
    await page.getByRole('link', { name: 'Ejercicios' }).click();
    const served = demo.allPaths.length;
    const sheet = await openAnimation(page, PULLUP);
    await moves(sheet);
    await expect(sheet.getByRole('button', { name: /Descargar/u })).toHaveCount(0);
    // La comprobación de actualización del service worker la hace el navegador y `setOffline` no la corta: bajo carga llega
    // tarde al servidor. No es una petición de la app; cualquier otra ruta sí hace fallar la prueba.
    expect(demo.allPaths.slice(served).filter((path) => !/^\/(?:sw|workbox-[\w-]+)\.js$/u.test(path))).toEqual([]);
    expect(problems).toEqual([]);
  });

  test('un ejercicio con la animación en borrador no la muestra', async ({ page }) => {
    await bootApp(page);
    // Primero un positivo: con el póster de BENCH pintado, la biblioteca ya cargó y la ausencia posterior significa algo.
    await openFicha(page, BENCH);
    await expect(viewButton(page, BENCH).locator('svg.an')).toBeVisible();
    await openFicha(page, CURL); // «Dumbbell Curl»: no activado, sin medio y sin consejos
    await settle(page);
    await expect(page.getByRole('button', { name: /^Ver ejecución/u })).toHaveCount(0);
    await expect(page.locator('svg.an')).toHaveCount(0);
  });

  test('la galería de desarrollo no existe en producción: redirige al inicio', async ({ page }) => {
    await bootApp(page);
    await page.goto('/dev/animaciones');
    await expect(page.getByRole('heading', { level: 1, name: /^Hola/u })).toBeVisible();
    expect(new URL(page.url()).pathname).toBe('/');
  });
});

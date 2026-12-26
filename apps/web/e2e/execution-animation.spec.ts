import type { Locator, Page } from '@playwright/test';
import { activatedLibrarySource } from './execution/animation-library';
import { DEFAULT_ITEMS, expect, test } from './execution/fixture';
import { BENCH, CURL, PULLUP, PUSHUP, bootApp, openFicha, openSheet, settle, sheetOf, viewButton, watchExternal } from './execution/helpers';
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

// ------------------------------------------------------------------ Ola A (docs/ux/animaciones/figura-v2.md, anexo v2.2)

type Box = { x: number; y: number; width: number; height: number };
const intersects = (a: Box, b: Box) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
/** Espera a que la hoja termine de entrar (transición de `transform`): antes, las cajas se miden en movimiento. */
async function sheetSettled(sheet: Locator) {
  await expect
    .poll(() => sheet.evaluate((el) => !el.hasAttribute('data-starting-style') && el.getAnimations({ subtree: true }).every((a) => !(a instanceof CSSTransition))), { intervals: [50] })
    .toBe(true);
}
async function boxOf(locator: Locator): Promise<Box> {
  const box = await locator.boundingBox();
  if (!box) throw new Error('sin caja: el elemento no se ve');
  return box;
}

test.describe('composición de la hoja (anexo v2.2 §A)', () => {
  for (const size of [
    { width: 320, height: 640 },
    { width: 360, height: 740 },
    { width: 1280, height: 800 },
  ]) {
    test(`CAV-17 y CAV-18 a ${size.width} px: mini mapa y chip fuera del escenario, mini mapa ≥ 72 px, sin desplazamiento horizontal`, async ({ page }) => {
      const problems = watchConsole(page);
      await page.setViewportSize(size);
      await bootApp(page);
      const sheet = await openAnimation(page, BENCH);
      await sheetSettled(sheet);
      const stage = await boxOf(stageOf(sheet));
      const mini = await boxOf(sheet.locator('.exec-mini'));
      const chip = await boxOf(sheet.locator('.exec-chip'));
      expect(intersects(mini, stage)).toBe(false);
      expect(intersects(chip, stage)).toBe(false);
      expect(mini.width).toBeGreaterThanOrEqual(72);
      const overflow = await sheet.evaluate((el) => ({ page: document.documentElement.scrollWidth - document.documentElement.clientWidth, sheet: el.scrollWidth - el.clientWidth }));
      expect(overflow).toEqual({ page: 0, sheet: 0 });
      expect(problems).toEqual([]);
    });
  }

  test('CAV-19 a 320 × 256 (1280 × 1024 al 400 %): escenario ≥ 164 px y «Pausar» enteros a la vez; cerrar se alcanza desplazando y con Escape', async ({ page }) => {
    const problems = watchConsole(page);
    await page.setViewportSize({ width: 320, height: 640 });
    await bootApp(page);
    await openFicha(page, BENCH);
    await page.setViewportSize({ width: 320, height: 256 });
    const sheet = await openSheet(page, BENCH);
    const stage = stageOf(sheet);
    await expect(stage.locator('svg.an')).toBeAttached();
    await sheetSettled(sheet);
    await stage.evaluate((el) => el.scrollIntoView({ block: 'start' }));
    const pause = sheet.getByRole('button', { name: 'Pausar' });
    await expect(stage).toBeInViewport({ ratio: 1 });
    await expect(pause).toBeInViewport({ ratio: 1 });
    expect((await boxOf(stage)).height).toBeGreaterThanOrEqual(164);
    const close = sheet.getByRole('button', { name: 'Cerrar' });
    await close.scrollIntoViewIfNeeded();
    await expect(close).toBeInViewport({ ratio: 1 });
    await page.keyboard.press('Escape');
    await expect(sheetOf(page)).toHaveCount(0);
    expect(problems).toEqual([]);
  });

  test('con movimiento reducido a 320 × 256, el selector de posición y «Reproducir» van debajo del escenario y antes que el chip', async ({ page }) => {
    const problems = watchConsole(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 320, height: 640 });
    await bootApp(page);
    await openFicha(page, BENCH);
    await page.setViewportSize({ width: 320, height: 256 });
    const sheet = await openSheet(page, BENCH);
    const stage = stageOf(sheet);
    await expect(stage.locator('svg.an')).toBeAttached();
    await sheetSettled(sheet);
    const play = sheet.getByRole('button', { name: 'Reproducir' });
    const selector = sheet.getByRole('button', { name: /^Posición 1 de \d$/u });
    const [stageBox, playBox, selectorBox, chipBox] = await Promise.all([boxOf(stage), boxOf(play), boxOf(selector), boxOf(sheet.locator('.exec-chip'))]);
    expect(selectorBox.y).toBeGreaterThanOrEqual(stageBox.y + stageBox.height);
    expect(chipBox.y).toBeGreaterThanOrEqual(playBox.y + playBox.height);
    expect(chipBox.y).toBeGreaterThanOrEqual(selectorBox.y + selectorBox.height);
    expect(problems).toEqual([]);
  });

  test('CAV-20 y CAV-22: borde del principal de 1,5 px y opaco en fase fuerte y normal, en la figura y en el mini mapa, con el mismo tono', async ({ page }, testInfo) => {
    const problems = watchConsole(page);
    await bootApp(page);
    const sheet = await openAnimation(page, BENCH);
    await sheet.getByRole('button', { name: 'Pausar' }).click();
    for (const theme of ['dark', 'light'] as const) {
      for (const intensity of ['strong', 'normal'] as const) {
        const styles = await sheet.evaluate(
          (el, { theme: t, intensity: level }) => {
            document.documentElement.dataset.theme = t;
            el.querySelector('svg.an')!.setAttribute('data-intensity', level);
            el.querySelector('.exec-mini')!.setAttribute('data-intensity', level);
            const read = (node: Element) => {
              const css = getComputedStyle(node);
              return { width: css.strokeWidth, opacity: css.strokeOpacity, stroke: css.stroke, effect: css.getPropertyValue('vector-effect') };
            };
            const legend = (kind: string) => getComputedStyle(el.querySelector(`.mm-legend ${kind}`)!);
            return {
              figure: read(el.querySelector('svg.an .an-m1')!),
              mini: read(el.querySelector(".exec-mini .r[data-state='primary']")!),
              tone: getComputedStyle(el.querySelector('svg.an .an-m1')!).fill,
              legend: { primary: legend('.sw-p').fill, secondary: legend('.sw-s').stroke },
            };
          },
          { theme, intensity },
        );
        for (const part of [styles.figure, styles.mini]) {
          expect(part.width).toBe('1.5px');
          expect(part.opacity).toBe('1');
          expect(part.effect).toBe('non-scaling-stroke');
        }
        expect(styles.mini.stroke).toBe(styles.figure.stroke);
        // La leyenda usa el mismo tono que la figura y el mini mapa, en principal y secundario.
        expect(styles.legend).toEqual({ primary: styles.tone, secondary: styles.tone });
      }
      await testInfo.attach(`borde-${theme}`, { body: await sheetOf(page).screenshot(), contentType: 'image/png' });
    }
    expect(problems).toEqual([]);
  });

  test('CAV-30 a 320 px: el SVG del póster mide ≥ 164 × 164 px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await bootApp(page);
    await openFicha(page, BENCH);
    const svg = viewButton(page, BENCH).locator('svg.an');
    await expect(svg).toBeVisible();
    const box = await boxOf(svg);
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(164);
  });
});

test.describe('figura: contorno sobre el brazo y relleno (anexo v2.2 §B y §C)', () => {
  test.use({ demoOptions: { items: DEFAULT_ITEMS, animationSource: activatedLibrarySource({ 'Push-up': 'Push-up' }) } });

  test('CAV-21: en flexiones abajo el contorno del pectoral va encima del brazo cercano', async ({ page }, testInfo) => {
    const problems = watchConsole(page);
    const csp = await watchCsp(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await bootApp(page);
    const sheet = await openAnimation(page, PUSHUP);
    await sheet.getByRole('button', { name: /^Posición 2 de \d$/u }).click();
    const svg = stageOf(sheet).locator('svg.an');
    const order = await svg.evaluate((el) => {
      const arm = el.querySelector('[data-layer="near-arm"]');
      const over = el.querySelector('[data-layer="near-arm-over"]');
      const outline = over?.querySelector('[data-outline^="pectoral"]');
      return { hasOutline: Boolean(outline), after: Boolean(arm && over && arm.compareDocumentPosition(over) & Node.DOCUMENT_POSITION_FOLLOWING) };
    });
    expect(order).toEqual({ hasOutline: true, after: true });
    await testInfo.attach('flexiones-abajo', { body: await stageOf(sheet).screenshot(), contentType: 'image/png' });
    expect(csp).toEqual([]);
    expect(problems).toEqual([]);
  });
});

// El catálogo simulado no tiene puente de glúteo: su animación se asigna a «Elevación de talones», que no tiene animación propia.
const CALF = 'Elevación de talones';
test.describe('figura: puente de glúteo relleno (anexo v2.2 §C)', () => {
  test.use({ demoOptions: { items: DEFAULT_ITEMS, animationSource: activatedLibrarySource({ 'Glute bridge': 'Calf Raise' }) } });

  test('CAV-25: en cada posición del puente de glúteo, el centro del muslo cercano no es color de fondo', async ({ page }, testInfo) => {
    const problems = watchConsole(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await bootApp(page);
    const sheet = await openAnimation(page, CALF);
    await sheetSettled(sheet);
    const svg = stageOf(sheet).locator('svg.an');
    const positions = sheet.getByRole('button', { name: /^Posición \d de \d$/u });
    const count = await positions.count();
    expect(count).toBeGreaterThanOrEqual(2);
    for (let i = 0; i < count; i++) {
      await positions.nth(i).click();
      await settle(page);
      // Muestreo de píxel (1 × 1 px CSS): el centro del muslo cercano frente a una zona vacía del escenario.
      const points = await svg.evaluate((el) => {
        const thigh = el.querySelector('[data-k="L:th"]') as SVGGraphicsElement;
        const m = thigh.getScreenCTM()!;
        const box = el.getBoundingClientRect();
        return { thigh: { x: m.a * 9 + m.e, y: m.b * 9 + m.f }, empty: { x: box.left + 6, y: box.top + 6 } };
      });
      const pixel = (p: { x: number; y: number }) => page.screenshot({ clip: { x: Math.round(p.x), y: Math.round(p.y), width: 1, height: 1 } });
      expect((await pixel(points.thigh)).equals(await pixel(points.empty)), `posición ${i + 1}`).toBe(false);
      await testInfo.attach(`puente-${i + 1}`, { body: await stageOf(sheet).screenshot(), contentType: 'image/png' });
    }
    expect(problems).toEqual([]);
  });
});

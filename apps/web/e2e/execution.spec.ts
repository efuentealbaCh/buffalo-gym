import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from './execution/fixture';
import {
  BENCH,
  CLIP_CACHE,
  CURL,
  IMG_CACHE,
  PULLUP,
  PUSHUP,
  SQUAT,
  TREADMILL,
  bootApp,
  cacheBytes,
  cachedPaths,
  createRoutine,
  openFicha,
  openSheet,
  saveRoutine,
  settingsOpen,
  settle,
  videoState,
  viewButton,
  sheetOf,
  watchExternal,
} from './execution/helpers';
import { watchConsole } from './helpers';

// «Ver ejecución» (ADR 0015 D9, EJ-5). Manifiesto y medios SINTÉTICOS (e2e/execution/): ninguna imagen de terceros ni red real.
// Limitación declarada: el clip es un WebM servido con nombre y tipo mp4 (el Chromium de Playwright no decodifica H.264), así
// que se prueban caché, rangos, estados y reproducción, NO la decodificación de H.264 (va en la lista manual de iPhone).

const url = (file: string) => `/exercise-media/${file}`;
const reducedMotion = { reducedMotion: 'reduce' } as const;

test.describe('ficha', () => {
  test('con demostración muestra el póster (solo la pose 1), el crédito y nada sale del origen', async ({ page, demo }) => {
    const problems = watchConsole(page);
    const outside = watchExternal(page, demo.url);
    await bootApp(page);
    await openFicha(page, BENCH);

    const poster = viewButton(page, BENCH);
    await expect(poster).toBeVisible();
    await expect(poster.locator('img')).toHaveAttribute('alt', `Posición inicial de ${BENCH}`);
    await expect(poster).toContainText('Mira el movimiento en 2 posiciones');
    await expect(page.getByText(/Ilustraciones: Everkinetic · «Obra Barbell Bench Press» · CC BY-SA 4\.0/u)).toBeVisible();
    await expect(page.getByRole('link', { name: 'Fuente' })).toHaveAttribute('href', 'https://example.org/origen/barbell-bench-press');
    await expect(page.getByRole('link', { name: 'Licencia' })).toHaveAttribute('rel', 'noopener noreferrer');

    // Bajo demanda: la ficha pide solo el póster; la pose 2 espera a abrir la hoja (ADR 0015 D3).
    const files = demo.media.byExercise.get('Barbell Bench Press')!;
    await expect.poll(() => demo.mediaRequests.map((r) => r.path)).toEqual([url(files.pose1)]);
    expect(demo.manifestServed()).toBeGreaterThan(0);
    expect(outside).toEqual([]);
    expect(problems).toEqual([]);
  });

  test('con clip el póster lo dice; sin medio, retirado, cardio o sin consejos no hay botón (CA-107, CA-108)', async ({ page, demo }) => {
    await bootApp(page);
    await openFicha(page, SQUAT);
    await expect(viewButton(page, SQUAT)).toContainText('Mira el movimiento en vídeo, sin sonido.');

    // Curl: sin medio y sin consejos. Jalón: retirado. Cinta: cardio con medio en el manifiesto (no elegible).
    for (const name of [CURL, 'Jalón al pecho', TREADMILL]) {
      await page.getByRole('link', { name: 'Ejercicios' }).click();
      await openFicha(page, name);
      await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
      await settle(page);
      await expect(page.getByRole('button', { name: /^Ver ejecución/u }), name).toHaveCount(0);
    }
    // Nada de lo anterior pidió imágenes de esos ejercicios.
    const requested = demo.mediaRequests.map((r) => r.path);
    for (const exercise of ['Lat Pulldown', 'Treadmill Run']) expect(requested.some((p) => p.includes(exercise.toLowerCase().replace(/ /gu, '-')))).toBe(false);
  });
});

test.describe('hoja con poses alternadas', () => {
  test('abre con el foco en el título, alterna la posición, pausa, cambia de velocidad y cierra con Escape devolviendo el foco', async ({ page, demo }) => {
    const problems = watchConsole(page);
    await bootApp(page);
    await openFicha(page, PUSHUP);
    const button = viewButton(page, PUSHUP);
    await expect(button.locator('img')).toBeVisible();

    const sheet = await openSheet(page, PUSHUP);
    await expect(sheet.getByRole('heading', { level: 2, name: 'Cómo se hace' })).toBeFocused();
    await expect(sheet.getByRole('img', { name: /^Animación de Flexiones: pasa de la posición 1 a la posición 2 y vuelve/u })).toBeVisible();
    // La hoja pide las dos poses y, hasta que las dos llegaron, no hay controles.
    const files = demo.media.byExercise.get('Push-up')!;
    await expect.poll(() => demo.mediaRequests.map((r) => r.path)).toContain(url(files.pose2));
    const pause = sheet.getByRole('button', { name: 'Pausar' });
    await expect(pause).toBeVisible();
    const chip = sheet.locator('.exec-chip[data-on="true"]');
    await expect(chip).toHaveText('Posición 1');
    await expect(chip).toHaveText('Posición 2'); // el ciclo avanza solo

    // Pausar congela la posición (2.2.2): pasa más que una pausa completa y el chip no cambia.
    await pause.click();
    await expect(sheet.getByRole('button', { name: 'Reanudar' })).toBeVisible();
    const frozen = await chip.textContent();
    await page.waitForTimeout(2200);
    await expect(chip).toHaveText(frozen!);

    // A 0,5× la pausa de la posición 1 dura 3,2 s: pasados 2,2 s sigue en la posición 1 (a 1× ya habría pasado a la 2).
    await sheet.getByRole('button', { name: '0,5×, velocidad media' }).click();
    await expect(sheet.getByRole('button', { name: '0,5×, velocidad media' })).toHaveAttribute('aria-pressed', 'true');
    await expect(sheet.getByRole('button', { name: '1×, velocidad normal' })).toHaveAttribute('aria-pressed', 'false');
    await sheet.getByRole('button', { name: 'Reiniciar' }).click();
    await expect(sheet.getByRole('button', { name: 'Pausar' })).toBeVisible();
    await expect(chip).toHaveText('Posición 1');
    await page.waitForTimeout(2200);
    await expect(chip).toHaveText('Posición 1');
    await expect(chip).toHaveText('Posición 2', { timeout: 5000 });

    // Escape cierra y el foco vuelve al botón que abrió la hoja.
    await page.keyboard.press('Escape');
    await expect(sheetOf(page)).toHaveCount(0);
    await expect(button).toBeFocused();
    expect(problems).toEqual([]);
  });

  test('las poses vistas se guardan y la hoja abre sin conexión sin pedir nada a la red', async ({ page, context, demo }) => {
    await bootApp(page);
    await openFicha(page, PUSHUP);
    const files = demo.media.byExercise.get('Push-up')!;
    const sheet = await openSheet(page, PUSHUP);
    await expect(sheet.getByRole('button', { name: 'Pausar' })).toBeVisible();
    await expect.poll(() => cachedPaths(page, IMG_CACHE)).toEqual([url(files.pose1), url(files.pose2)].sort());
    await page.keyboard.press('Escape');

    const before = demo.mediaRequests.length;
    await context.setOffline(true);
    const again = await openSheet(page, PUSHUP);
    await expect(again.getByRole('button', { name: 'Pausar' })).toBeVisible();
    await expect(again.getByRole('alert')).toHaveCount(0);
    const loaded = await again.locator('img.exec-media').evaluateAll((images) => images.map((img) => (img as HTMLImageElement).naturalWidth));
    expect(loaded).toEqual([160, 160]);
    expect(demo.mediaRequests.length).toBe(before);
  });

  test('cargando: mientras llega la pose 2 se ve «Cargando animación…» y luego los controles', async ({ page, demo }) => {
    await bootApp(page);
    await openFicha(page, PUSHUP);
    await expect(viewButton(page, PUSHUP).locator('img')).toBeVisible();
    await expect.poll(() => demo.mediaRequests.length).toBe(1); // el póster ya está en la caché de la service worker
    const release = demo.holdMedia();
    const sheet = await openSheet(page, PUSHUP);
    await expect(sheet.getByRole('status').filter({ hasText: 'Cargando animación…' })).toBeVisible();
    await expect(sheet.getByRole('button', { name: 'Pausar' })).toHaveCount(0);
    release();
    await expect(sheet.getByRole('button', { name: 'Pausar' })).toBeVisible();
    await expect(sheet.getByText('Cargando animación…')).toHaveCount(0);
  });

  test('error de carga: aviso con Reintentar, sin culpar a la persona, y Reintentar recupera', async ({ page, demo }) => {
    await bootApp(page);
    await openFicha(page, PUSHUP);
    await expect(viewButton(page, PUSHUP).locator('img')).toBeVisible();
    demo.setMediaStatus(500);
    const sheet = await openSheet(page, PUSHUP);
    const alert = sheet.getByRole('alert');
    await expect(alert).toContainText('No pudimos cargar la animación');
    await expect(alert).toContainText('Los consejos siguen disponibles.');
    await expect(sheet.getByRole('button', { name: 'Pausar' })).toHaveCount(0);

    demo.setMediaStatus(200);
    await sheet.getByRole('button', { name: 'Reintentar' }).click();
    await expect(sheet.getByRole('button', { name: 'Pausar' })).toBeVisible();
    await expect(sheet.getByRole('alert')).toHaveCount(0);
  });

  test('sin conexión y sin la pose 2 guardada: «Esta demostración no está guardada», nunca un error rojo', async ({ page, context }, testInfo) => {
    await bootApp(page);
    await openFicha(page, PUSHUP);
    await expect(viewButton(page, PUSHUP).locator('img')).toBeVisible();
    await context.setOffline(true);
    const sheet = await openSheet(page, PUSHUP);
    await expect(sheet.getByText('Esta demostración no está guardada')).toBeVisible();
    await expect(sheet.getByText('Sin conexión no se puede ver. Mientras tanto, lee los consejos.')).toBeVisible();
    await expect(sheet.getByRole('alert')).toHaveCount(0);
    await expect(sheet.getByText('No pudimos cargar la animación')).toHaveCount(0);

    const goTips = sheet.getByRole('button', { name: 'Leer los consejos' });
    if (testInfo.project.name === 'movil') {
      await goTips.click();
      await expect(sheet.getByRole('tab', { name: 'Consejos' })).toHaveAttribute('aria-selected', 'true');
    } else {
      await expect(goTips).toHaveCount(0); // en escritorio los consejos ya están al lado
    }
  });
});

test.describe('hoja con clip y «Guardar demostraciones»', () => {
  test('por defecto guarda el clip completo, lo reproduce en bucle desde la caché y funciona sin conexión', async ({ page, context, demo }) => {
    const problems = watchConsole(page);
    const outside = watchExternal(page, demo.url);
    await bootApp(page);
    await openFicha(page, SQUAT);
    const clip = demo.media.byExercise.get('Barbell Squat')!.clip!;
    const sheet = await openSheet(page, SQUAT);

    await expect(sheet.getByText('Guardada en tu teléfono')).toBeVisible();
    await expect.poll(() => cachedPaths(page, CLIP_CACHE)).toEqual([url(clip)]);
    await expect(sheet.getByRole('img', { name: 'Vídeo de Sentadilla con barra, sin sonido. Los pasos escritos están en Consejos.' })).toBeVisible();
    await expect.poll(async () => (await videoState(page))?.readyState).toBeGreaterThanOrEqual(2);
    expect(await videoState(page)).toMatchObject({ paused: false, loop: true, muted: true, error: null, hidden: false });
    // La app lo bajó UNA vez, completo y sin rango; la reproducción salió de la caché (la SW no volvió a la red).
    const clipRequests = () => demo.mediaRequests.filter((r) => r.path === url(clip));
    expect(clipRequests()).toHaveLength(1);
    expect(clipRequests()[0]!.range).toBeUndefined();

    // Sin conexión: el clip guardado se reproduce con rangos desde la caché.
    await page.keyboard.press('Escape');
    await context.setOffline(true);
    const offline = await openSheet(page, SQUAT);
    await expect(offline.getByText('Guardada en tu teléfono')).toBeVisible();
    await expect.poll(async () => (await videoState(page))?.readyState).toBeGreaterThanOrEqual(2);
    const state = await videoState(page);
    expect(state?.error).toBeNull();
    expect(state?.duration).toBeGreaterThan(1);
    expect(clipRequests()).toHaveLength(1);
    await expect(offline.getByRole('button', { name: 'Pausar' })).toBeVisible();

    // Quitar la guarda libera la caché; con conexión sigue viéndose desde la red.
    await context.setOffline(false);
    await offline.getByRole('button', { name: 'Quitar la demostración guardada en tu teléfono' }).click();
    await expect.poll(() => cachedPaths(page, CLIP_CACHE)).toEqual([]);
    await expect(offline.getByRole('button', { name: /^Descargar para ver sin conexión/u })).toBeVisible();
    expect(outside).toEqual([]);
    expect(problems).toEqual([]);
  });

  test('con el ajuste apagado el clip se ve desde la red con rangos, no se guarda y se puede descargar a mano', async ({ page, demo }) => {
    await bootApp(page);
    await settingsOpen(page);
    const toggle = page.getByRole('switch', { name: /Guardar demostraciones para usar sin conexión/u });
    await expect(toggle).toHaveAttribute('aria-checked', 'true'); // PC-3: activado por defecto
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-checked', 'false');
    await expect(page.getByText('Desactivado')).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('bg.execution.saveDemos'))).toBe('0');
    await page.reload();
    await expect(page.getByRole('switch', { name: /Guardar demostraciones/u })).toHaveAttribute('aria-checked', 'false'); // sobrevive a la recarga

    await page.getByRole('link', { name: 'Ejercicios' }).click();
    await openFicha(page, SQUAT);
    const clip = demo.media.byExercise.get('Barbell Squat')!.clip!;
    const sheet = await openSheet(page, SQUAT);
    const download = sheet.getByRole('button', { name: /^Descargar para ver sin conexión \(/u });
    await expect(download).toBeVisible();
    await expect.poll(async () => (await videoState(page))?.readyState).toBeGreaterThanOrEqual(2);
    expect(await cachedPaths(page, CLIP_CACHE)).toEqual([]);
    expect(demo.mediaRequests.some((r) => r.path === url(clip) && r.range !== undefined)).toBe(true);

    await download.click();
    await expect(sheet.getByText('Guardada en tu teléfono')).toBeVisible();
    expect(await cachedPaths(page, CLIP_CACHE)).toEqual([url(clip)]);
  });

  test('con el ajuste apagado y sin conexión, las poses ya vistas reemplazan al clip con su aviso', async ({ page, context, demo }) => {
    await bootApp(page);
    await settingsOpen(page);
    await page.getByRole('switch', { name: /Guardar demostraciones/u }).click();
    const files = demo.media.byExercise.get('Barbell Squat')!;
    await page.evaluate(async (urls) => {
      for (const u of urls) await fetch(u); // «las vio antes»: la service worker las guarda
    }, [url(files.pose1), url(files.pose2)]);
    await expect.poll(() => cachedPaths(page, IMG_CACHE)).toHaveLength(2);

    await page.getByRole('link', { name: 'Ejercicios' }).click();
    await openFicha(page, SQUAT);
    await context.setOffline(true);
    const sheet = await openSheet(page, SQUAT);
    await expect(sheet.getByText('Sin conexión se ven las posiciones guardadas. El vídeo no está guardado en este teléfono.')).toBeVisible();
    await expect(sheet.getByRole('img', { name: /^Animación de Sentadilla con barra/u })).toBeVisible();
    await expect(sheet.getByRole('alert')).toHaveCount(0);
    expect(await videoState(page)).toBeNull();
  });

});

test.describe('clip alterado en la red', () => {
  test.use({ demoOptions: { items: [{ nameEn: 'Barbell Squat', clip: true }], tamperClip: true } });

  test('no se guarda (integridad sha256) y caen las poses, sin error ni vídeo', async ({ page, demo }) => {
    await bootApp(page);
    await openFicha(page, SQUAT);
    const sheet = await openSheet(page, SQUAT);
    await expect(sheet.getByRole('img', { name: /^Animación de .*: pasa de la posición 1 a la posición 2/u })).toBeVisible();
    await expect(sheet.getByRole('alert')).toHaveCount(0);
    expect(await cachedPaths(page, CLIP_CACHE)).toEqual([]);
    expect(await videoState(page)).toBeNull();
    expect(demo.mediaRequests.filter((r) => r.path.endsWith('.mp4'))).toHaveLength(1);
  });
});

test.describe('tope de la caché de clips (30 MB)', () => {
  const prefill = (page: import('@playwright/test').Page, entries: [string, number][]) =>
    page.evaluate(
      async ({ cacheName, list }) => {
        const cache = await caches.open(cacheName);
        for (const [path, bytes] of list) await cache.put(path, new Response('relleno', { headers: { 'Content-Length': String(bytes), 'Content-Type': 'video/mp4' } }));
      },
      { cacheName: CLIP_CACHE, list: entries },
    );

  test('al pasar el tope desaloja primero lo más antiguo y el total queda en 30 MB o menos', async ({ page, demo }) => {
    await bootApp(page);
    await openFicha(page, SQUAT);
    const clip = demo.media.byExercise.get('Barbell Squat')!.clip!;
    // 15 000 000 + 14 999 000 = 29 999 000: el clip (2 346 B) ya no cabe sin desalojar.
    await prefill(page, [
      ['/exercise-media/antiguo.aaaaaaaaaaaa.mp4', 15_000_000],
      ['/exercise-media/reciente.bbbbbbbbbbbb.mp4', 14_999_000],
    ]);
    const sheet = await openSheet(page, SQUAT);
    await expect(sheet.getByText('Guardada en tu teléfono')).toBeVisible();
    expect(await cachedPaths(page, CLIP_CACHE)).toEqual(['/exercise-media/reciente.bbbbbbbbbbbb.mp4', url(clip)].sort());
    expect(await cacheBytes(page, CLIP_CACHE)).toBeLessThanOrEqual(30_000_000);
  });

  test('si cabe, no desaloja nada', async ({ page, demo }) => {
    await bootApp(page);
    await openFicha(page, SQUAT);
    const clip = demo.media.byExercise.get('Barbell Squat')!.clip!;
    await prefill(page, [['/exercise-media/otro.aaaaaaaaaaaa.mp4', 15_000_000]]);
    const sheet = await openSheet(page, SQUAT);
    await expect(sheet.getByText('Guardada en tu teléfono')).toBeVisible();
    expect(await cachedPaths(page, CLIP_CACHE)).toEqual(['/exercise-media/otro.aaaaaaaaaaaa.mp4', url(clip)].sort());
  });
});

test.describe('Ajustes › Demostraciones', () => {
  test('muestra lo guardado y «Borrar demostraciones» vacía las dos cachés tras confirmar', async ({ page, demo }) => {
    await bootApp(page);
    await openFicha(page, PUSHUP);
    await expect(await openSheet(page, PUSHUP).then((s) => s.getByRole('button', { name: 'Pausar' }))).toBeVisible();
    await page.keyboard.press('Escape');
    await page.getByRole('link', { name: 'Ejercicios' }).click();
    await openFicha(page, SQUAT);
    await expect(await openSheet(page, SQUAT).then((s) => s.getByText('Guardada en tu teléfono'))).toBeVisible();
    await page.keyboard.press('Escape');

    await settingsOpen(page);
    const card = page.getByRole('region', { name: 'Demostraciones' });
    await expect(card).toContainText('2 demostraciones guardadas');
    const clear = card.getByRole('button', { name: 'Borrar demostraciones' });
    await clear.click();
    const confirm = page.getByRole('dialog', { name: '¿Borrar las demostraciones guardadas?' });
    await expect(confirm).toContainText('Tu historial y tus rutinas no cambian.');
    await confirm.getByRole('button', { name: 'Cancelar' }).click();
    expect(await cachedPaths(page, CLIP_CACHE)).toHaveLength(1); // cancelar no borra

    await clear.click();
    await page.getByRole('dialog', { name: '¿Borrar las demostraciones guardadas?' }).getByRole('button', { name: 'Borrar', exact: true }).click();
    await expect.poll(() => cachedPaths(page, CLIP_CACHE)).toEqual([]);
    expect(await cachedPaths(page, IMG_CACHE)).toEqual([]);
    await expect(clear).toBeDisabled();
    expect(demo.manifestServed()).toBeGreaterThan(0);
  });

  test('la poda al arrancar borra de las cachés lo retirado o desconocido y conserva lo activo', async ({ page, demo }) => {
    await bootApp(page);
    const active = demo.media.byExercise.get('Push-up')!.pose1;
    const retired = demo.media.byExercise.get('Lat Pulldown')!.pose1;
    await page.evaluate(
      async ({ cacheName, files }) => {
        const cache = await caches.open(cacheName);
        for (const file of files) await cache.put(`/exercise-media/${file}`, new Response('x', { headers: { 'Content-Type': 'image/png' } }));
      },
      { cacheName: IMG_CACHE, files: [active, retired, 'desconocido.cccccccccccc.png'] },
    );
    await page.reload();
    await expect.poll(() => cachedPaths(page, IMG_CACHE)).toEqual([url(active)]);
  });
});

test.describe('Créditos', () => {
  test('lista los clips con autor y licencia y avisa que no están bajo Apache-2.0, sin conexión', async ({ page, context }) => {
    await bootApp(page);
    await settingsOpen(page);
    await page.getByRole('link', { name: /Créditos/u }).click();
    await context.setOffline(true);
    const section = page.getByRole('region', { name: 'Demostraciones de ejercicios' });
    await expect(section).toContainText('Estos archivos no están bajo la licencia del código (Apache-2.0)');
    await expect(section).toContainText('Ilustraciones de Everkinetic');
    await expect(section).toContainText('«Obra Barbell Squat»');
    await expect(section).toContainText('CC BY 4.0');
    await expect(section).toContainText('Ningún autor ni institución citada patrocina ni respalda Buffalo Gym.');
    for (const link of await section.getByRole('link').all()) await expect(link).toHaveAttribute('target', '_blank');
  });
});

test.describe('movimiento reducido', () => {
  test.use({ contextOptions: reducedMotion });

  test('poses: no arranca sola, el selector cambia al instante y «Reproducir» hace un solo ciclo', async ({ page }) => {
    await bootApp(page);
    await openFicha(page, PUSHUP);
    const sheet = await openSheet(page, PUSHUP);
    await expect(sheet.getByText('Tienes activado «reducir movimiento», así que la animación no se reproduce sola.')).toBeVisible();
    await expect(sheet.getByRole('button', { name: 'Reproducir' })).toBeVisible();
    await expect(sheet.getByRole('button', { name: 'Reiniciar' })).toHaveCount(0);
    await expect(sheet.getByRole('button', { name: '0,5×, velocidad media' })).toHaveCount(0);
    const chip = sheet.locator('.exec-chip[data-on="true"]');
    await expect(chip).toHaveText('Posición 1');
    await page.waitForTimeout(2400); // más que la pausa de 1,6 s: sin movimiento no cambia
    await expect(chip).toHaveText('Posición 1');

    const group = sheet.getByRole('group', { name: 'Ver posición' });
    await group.getByRole('button', { name: 'Posición 2' }).click();
    await expect(group.getByRole('button', { name: 'Posición 2' })).toHaveAttribute('aria-pressed', 'true');
    await expect(chip).toHaveText('Posición 2');
    await expect(sheet.locator('img.exec-second')).toHaveAttribute('data-show', 'true');
    await expect(sheet.locator('img.exec-second')).toHaveAttribute('style', /transition-duration: 0ms/u); // cambio instantáneo

    await group.getByRole('button', { name: 'Posición 1' }).click();
    await sheet.getByRole('button', { name: 'Reproducir' }).click();
    await expect(sheet.getByRole('button', { name: 'Pausar' })).toBeVisible();
    await expect(chip).toHaveText('Posición 2'); // recorre las dos posiciones
    await expect(sheet.getByRole('button', { name: 'Reproducir' })).toBeVisible({ timeout: 10_000 }); // y se detiene (≤ 5 s, WCAG 2.2.2)
    await expect(chip).toHaveText('Posición 1');
    await page.waitForTimeout(2400);
    await expect(chip).toHaveText('Posición 1');
  });

  test('clip: no se reproduce solo, no hace bucle y «Reproducir» lo reproduce una vez', async ({ page }) => {
    await bootApp(page);
    await openFicha(page, SQUAT);
    const sheet = await openSheet(page, SQUAT);
    await expect(sheet.getByText('Guardada en tu teléfono')).toBeVisible();
    await expect(sheet.getByRole('button', { name: 'Reproducir' })).toBeVisible();
    const idle = await videoState(page);
    expect(idle).toMatchObject({ paused: true, loop: false, hidden: true });
    expect(idle?.time).toBe(0);
    await page.waitForTimeout(1500);
    expect((await videoState(page))?.time).toBe(0);

    await sheet.getByRole('button', { name: 'Reproducir' }).click();
    await expect.poll(async () => (await videoState(page))?.time ?? 0).toBeGreaterThan(0);
    await expect(sheet.getByRole('button', { name: 'Reproducir' })).toBeVisible({ timeout: 10_000 });
    const done = await videoState(page);
    expect(done?.paused).toBe(true);
    expect(done?.error).toBeNull();
  });
});

test.describe('rutina y sesión', () => {
  test('el botón «Ver» está solo en ejercicios con demostración, abre la hoja y devuelve el foco', async ({ page }) => {
    await bootApp(page);
    await createRoutine(page, [BENCH, CURL, PULLUP]);
    await settle(page);
    const pills = page.getByRole('button', { name: /^Ver ejecución:/u });
    await expect(pills).toHaveCount(2);
    await expect(viewButton(page, BENCH)).toHaveText('Ver');
    await expect(viewButton(page, CURL)).toHaveCount(0);

    const sheet = await openSheet(page, PULLUP);
    await expect(sheet.getByRole('heading', { level: 2, name: 'Cómo se hace' })).toBeFocused();
    await expect(sheet.getByText('Cómo se hace').first()).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(sheetOf(page)).toHaveCount(0);
    await expect(viewButton(page, PULLUP)).toBeFocused();
    // La rutina no se perdió al ver la hoja.
    await saveRoutine(page);
  });

  test('en la sesión la hoja deja correr el descanso y no pierde la serie hecha', async ({ page }) => {
    await bootApp(page);
    await createRoutine(page, [BENCH]);
    await saveRoutine(page);
    await page.getByRole('link', { name: 'Hoy' }).click();
    await page.getByRole('button', { name: /Empezar sesión/u }).click();
    await page.getByRole('button', { name: 'Serie hecha' }).first().click();
    await expect(page.getByRole('region', { name: 'Descanso' })).toBeVisible();

    const sheet = await openSheet(page, BENCH);
    const strip = sheet.getByRole('timer');
    await expect(strip).toHaveText(/Descanso \d+:\d{2} · sigue corriendo/u);
    const first = await strip.textContent();
    await expect.poll(() => strip.textContent(), { timeout: 5000 }).not.toBe(first); // sigue corriendo con la hoja abierta

    await page.keyboard.press('Escape');
    await expect(sheetOf(page)).toHaveCount(0);
    await expect(viewButton(page, BENCH)).toBeFocused();
    await expect(page.getByRole('button', { name: 'Hecha', exact: true })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Descanso' })).toBeVisible();
  });

  test('móvil: las pestañas Ejecución y Consejos cambian con las flechas', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'movil', 'en escritorio no hay pestañas: los consejos van al lado');
    await bootApp(page);
    await openFicha(page, BENCH);
    const sheet = await openSheet(page, BENCH);
    const move = sheet.getByRole('tab', { name: 'Ejecución' });
    await expect(move).toHaveAttribute('aria-selected', 'true');
    await move.focus();
    await page.keyboard.press('ArrowRight');
    await expect(sheet.getByRole('tab', { name: 'Consejos' })).toHaveAttribute('aria-selected', 'true');
    await expect(sheet.getByRole('tab', { name: 'Consejos' })).toBeFocused();
    await expect(sheet.getByRole('heading', { name: 'Respiración' })).toBeVisible();
  });
});

test.describe('sin manifiesto de medios', () => {
  test.use({ demoOptions: { items: [] } });

  test('con el manifiesto vacío la app sigue: sin póster, sin tarjeta, y la hoja de un ejercicio con consejos abre en Consejos', async ({ page, demo }, testInfo) => {
    const problems = watchConsole(page);
    await bootApp(page);
    await openFicha(page, BENCH);
    await settle(page);
    expect(demo.manifestServed()).toBeGreaterThan(0);
    await expect(page.getByRole('button', { name: /^Ver ejecución/u })).toHaveCount(0); // la ficha sin medio no lleva póster (PC-8)
    await expect(page.getByRole('heading', { level: 2, name: 'Músculos que trabaja' })).toBeVisible(); // el mapa sigue

    await createRoutine(page, [BENCH, PUSHUP]);
    await settle(page);
    await expect(viewButton(page, PUSHUP)).toHaveCount(0); // sin medio y sin consejos: nada que ver
    const sheet = await openSheet(page, BENCH);
    await expect(sheet.getByText('Sin demostración todavía').locator('visible=true').first()).toBeVisible();
    await expect(sheet.getByRole('heading', { name: 'Respiración' })).toBeVisible();
    if (testInfo.project.name === 'movil') await expect(sheet.getByRole('tab', { name: 'Consejos' })).toHaveAttribute('aria-selected', 'true'); // abre en Consejos (D8)
    await page.keyboard.press('Escape');
    await saveRoutine(page);

    await settingsOpen(page);
    await expect(page.getByRole('heading', { name: 'Demostraciones' })).toHaveCount(0);
    await page.getByRole('link', { name: /Créditos/u }).click();
    await expect(page.getByText('Por ahora no hay demostraciones de terceros en esta versión.')).toBeVisible();
    expect(demo.mediaRequests).toEqual([]);
    expect(problems).toEqual([]);
  });
});

test.describe('manifiesto inválido', () => {
  test.use({ demoOptions: { items: [], manifestSource: 'export default { schemaVersion: 2, items: "no" };' } });

  test('se ignora con un aviso en consola y la app sigue', async ({ page }) => {
    const problems = watchConsole(page);
    await bootApp(page);
    await openFicha(page, BENCH);
    await settle(page);
    await expect(page.getByRole('button', { name: /^Ver ejecución/u })).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 1, name: BENCH })).toBeVisible();
    expect(problems.some((p) => p.includes('exercise-media: manifiesto inválido'))).toBe(true);
    expect(problems.filter((p) => !p.includes('exercise-media: manifiesto inválido'))).toEqual([]);
  });
});

test.describe('manifiesto real del repositorio', () => {
  test.use({ demoOptions: { items: [], realManifest: true } });

  test('compila y arranca sin demostraciones: la app sigue y no se pide ningún medio', async ({ page, demo }) => {
    const problems = watchConsole(page);
    await bootApp(page);
    await openFicha(page, BENCH);
    await settle(page);
    await expect(page.getByRole('heading', { level: 2, name: 'Músculos que trabaja' })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Ver ejecución/u })).toHaveCount(0);
    await expect(page.getByText(/^Ilustraciones: Everkinetic/u)).toHaveCount(0);
    await settingsOpen(page);
    await expect(page.getByRole('heading', { name: 'Demostraciones' })).toHaveCount(0);
    await page.getByRole('link', { name: /Créditos/u }).click();
    await expect(page.getByText('Por ahora no hay demostraciones de terceros en esta versión.')).toBeVisible();
    expect(demo.mediaRequests).toEqual([]);
    expect(problems).toEqual([]);
  });
});

test.describe('service worker y peso', () => {
  // Corre desde apps/web (cwd de Playwright); el build de las pruebas queda en dist/e2e.
  const dist = join(import.meta.dirname, '..', 'dist', 'e2e');
  const precacheUrls = () => [...readFileSync(join(dist, 'sw.js'), 'utf8').matchAll(/\burl:"([^"]+)"/gu)].map((m) => m[1]!);

  test('la service worker no precachea medios y solo registra las dos rutas de ejecución', async () => {
    const sw = readFileSync(join(dist, 'sw.js'), 'utf8');
    const urls = precacheUrls();
    expect(urls.length).toBeGreaterThan(20);
    expect(urls.filter((u) => u.includes('exercise-media/') || /\.(mp4|webm|webp)$/u.test(u))).toEqual([]);
    expect(sw).toContain('exercise-media-img-v1');
    expect(sw).toContain('exercise-media-clip-v1');
    // La guarda `x-bg-sw-store` solo es una condición de la ruta de clips: ninguna respuesta de la app la envía.
    expect(readFileSync(join(dist, '_headers'), 'utf8')).not.toContain('x-bg-sw-store');
  });

  test('peso del precache dentro del presupuesto (ADR 0015 D3: ~1,08 MB + hoja y manifiesto ≈ 1,3 MB)', async () => {
    const urls = precacheUrls();
    const total = urls.reduce((sum, u) => sum + statSync(join(dist, u)).size, 0);
    const chunks = urls.filter((u) => /exercise-media\.manifest|ExecutionSheet|media-cache|save-setting/u.test(u));
    console.log(`PRECACHE ${urls.length} archivos, ${total} bytes; chunks de ejecución: ${chunks.map((u) => `${u}=${statSync(join(dist, u)).size}`).join(', ')}`);
    expect(total).toBeLessThanOrEqual(1_400_000);
  });

  test('tras ver poses y clip, ninguna caché de precache contiene medios', async ({ page, demo }) => {
    await bootApp(page);
    await openFicha(page, SQUAT);
    await expect(await openSheet(page, SQUAT).then((s) => s.getByText('Guardada en tu teléfono'))).toBeVisible();
    const offenders = await page.evaluate(async () => {
      const found: string[] = [];
      for (const name of await caches.keys()) {
        if (name.startsWith('exercise-media-')) continue;
        for (const request of await (await caches.open(name)).keys()) if (request.url.includes('/exercise-media/')) found.push(`${name}: ${request.url}`);
      }
      return found;
    });
    expect(offenders).toEqual([]);
    expect(demo.mediaRequests.length).toBeGreaterThan(0);
  });
});

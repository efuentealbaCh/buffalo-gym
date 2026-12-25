import { type Page, expect, test } from '@playwright/test';
import { createOwner } from './helpers';

const EXERCISE = 'Press de banca con barra';

async function createRoutine(page: Page) {
  await page.getByRole('link', { name: 'Rutinas' }).click();
  await page.getByRole('link', { name: 'Crear mi primera rutina' }).click();
  await page.getByLabel('Nombre de la rutina').fill('Empuje');
  await page.getByRole('button', { name: 'Agregar ejercicio' }).click();
  await page.getByRole('dialog').getByRole('searchbox').fill(EXERCISE);
  await page.getByRole('dialog').getByRole('button', { name: new RegExp(EXERCISE) }).click();
  await page.getByRole('button', { name: 'Guardar rutina' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Rutinas' })).toBeVisible();
}

async function startWithRest(page: Page) {
  await createOwner(page);
  await createRoutine(page);
  await page.getByRole('button', { name: /Empezar sesión/ }).click();
  await page.getByRole('button', { name: 'Serie hecha' }).first().click();
  await expect(page.getByRole('region', { name: 'Descanso' })).toBeVisible();
}

/** Contraste WCAG entre dos colores CSS ya calculados por el navegador. */
async function contrast(page: Page, fg: string, bg: string) {
  return page.evaluate(
    ([a, b]) => {
      const parse = (v: string) => {
        const c = document.createElement('canvas').getContext('2d')!;
        c.fillStyle = v;
        c.fillRect(0, 0, 1, 1);
        const d = c.getImageData(0, 0, 1, 1).data;
        return [d[0]!, d[1]!, d[2]!];
      };
      const lum = ([r, g, bl]: number[]) => {
        const f = (x: number) => { const s = x / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
        return 0.2126 * f(r!) + 0.7152 * f(g!) + 0.0722 * f(bl!);
      };
      const [l1, l2] = [lum(parse(a!)), lum(parse(b!))];
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    },
    [fg, bg],
  );
}

test('la barra de descanso no tapa el elemento con foco al recorrer con Tab (A1)', async ({ page }) => {
  await startWithRest(page);
  const restTop = await page.evaluate(() => document.querySelector('.rest')!.getBoundingClientRect().top);
  expect(restTop).toBeGreaterThan(0);
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press('Tab');
    const result = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      const rest = document.querySelector('.rest');
      if (!el || el === document.body || rest?.contains(el)) return { skip: true as const };
      const r = el.getBoundingClientRect();
      const top = rest!.getBoundingClientRect().top;
      return { skip: false as const, bottom: r.bottom, top };
    });
    if (!result.skip) expect(result.bottom, `elemento ${i}`).toBeLessThanOrEqual(result.top + 1);
  }
});

test('«Saltar descanso» cumple el contraste en oscuro y claro (M1)', async ({ page }) => {
  await startWithRest(page);
  for (const theme of ['dark', 'light']) {
    await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
    const colors = await page.evaluate(() => {
      const button = document.querySelector('.rest .btn.txt') as HTMLElement;
      return { fg: getComputedStyle(button).color, bg: getComputedStyle(document.querySelector('.rest')!).backgroundColor };
    });
    expect(await contrast(page, colors.fg, colors.bg), theme).toBeGreaterThanOrEqual(4.5);
  }
});

test('con poca altura la barra de descanso es compacta (M7)', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 400 });
  await startWithRest(page);
  const height = await page.evaluate(() => document.querySelector('.rest')!.getBoundingClientRect().height);
  expect(height).toBeLessThanOrEqual(400 * 0.22);
  // Y el contenido sigue siendo alcanzable: el último botón de la página se puede llevar sobre la barra.
  await page.getByRole('button', { name: 'Descartar sesión' }).scrollIntoViewIfNeeded();
  const clear = await page.evaluate(() => {
    const b = [...document.querySelectorAll('button')].find((x) => x.textContent?.includes('Descartar sesión'))!;
    return b.getBoundingClientRect().bottom <= document.querySelector('.rest')!.getBoundingClientRect().top + 1;
  });
  expect(clear).toBe(true);
});

test('el foco de «Deshacer» se ve sobre la barra clara en ambos temas (M2)', async ({ page }) => {
  await page.clock.install();
  await createOwner(page);
  await createRoutine(page);
  await page.getByRole('button', { name: 'Rutina: Empuje' }).click();
  await page.getByRole('button', { name: 'Eliminar' }).click();
  // «Deshacer» solo dura 10 s y con la máquina cargada el recorrido tarda más: se detiene el reloj de la página
  // antes de eliminar (+60 s porque pauseAt solo avanza hacia delante).
  await page.clock.pauseAt(Date.now() + 60_000);
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Eliminar' }).click();
  // El cierre de la hoja espera fotogramas, que con el reloj detenido solo avanzan a pedido.
  await expect(async () => {
    await page.clock.runFor(100);
    await expect(dialog).toHaveCount(0, { timeout: 100 });
  }).toPass();
  await page.clock.runFor(100); // y devuelve el foco en el fotograma siguiente
  const undo = page.getByRole('button', { name: 'Deshacer' });
  await expect(undo).toBeVisible();
  await expect(page.getByRole('heading', { level: 1, name: 'Rutinas' })).toBeFocused();
  for (const theme of ['dark', 'light']) {
    await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
    await undo.focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    const colors = await page.evaluate(() => {
      const button = document.activeElement as HTMLElement;
      return { ring: getComputedStyle(button).outlineColor, bar: getComputedStyle(document.querySelector('.undo-bar')!).backgroundColor, focused: button.textContent };
    });
    expect(colors.focused).toBe('Deshacer');
    expect(await contrast(page, colors.ring, colors.bar), theme).toBeGreaterThanOrEqual(3);
  }
});

test('cada pantalla pone su título en la pestaña (A3) y el foco no cae al body al saltar el descanso (A2)', async ({ page }) => {
  await startWithRest(page);
  await expect(page).toHaveTitle('Empuje · Buffalo Gym');
  await page.getByRole('button', { name: 'Saltar descanso' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Empuje' })).toBeFocused();
});

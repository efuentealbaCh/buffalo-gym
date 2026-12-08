import { expect, test } from '@playwright/test';
import { createOwner, expectNoHorizontalScroll, watchConsole } from './helpers';

// Paso 16b: catálogo → rutina → sesión, todo contra IndexedDB. La API simulada vive en la página, así que
// `setOffline` corta el resto de la red (shell, fuentes) y comprueba que nada de esto necesita servidor.
test('catálogo, rutina y sesión funcionan sin conexión y sobreviven a una recarga', async ({ page, context }) => {
  const problems = watchConsole(page);
  await createOwner(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);

  await page.getByRole('link', { name: 'Ejercicios' }).click();
  await expect(page.getByText('18 ejercicios')).toBeVisible();
  await expectNoHorizontalScroll(page);

  await context.setOffline(true);

  // Búsqueda sin tildes y filtro, sin red.
  await page.getByRole('searchbox', { name: 'Buscar ejercicio' }).fill('BICEPS');
  await expect(page.getByText('1 ejercicio', { exact: true })).toBeVisible();
  await page.getByRole('searchbox', { name: 'Buscar ejercicio' }).fill('');

  // Rutina nueva con dos ejercicios.
  await page.getByRole('link', { name: 'Rutinas' }).click();
  await page.getByRole('link', { name: 'Crear mi primera rutina' }).click();
  await page.getByLabel('Nombre de la rutina').fill('Empuje A');
  for (const name of ['Press de banca con barra', 'Flexiones']) {
    await page.getByRole('button', { name: 'Agregar ejercicio' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('searchbox').fill(name);
    await dialog.getByRole('button', { name: new RegExp(name, 'u') }).click();
  }
  await page.getByRole('button', { name: 'Guardar rutina' }).click();
  await expect(page.getByText('Empuje A')).toBeVisible();

  // Sesión: una serie hecha con un toque y recarga a mitad de camino (CA-22).
  await page.getByRole('link', { name: 'Hoy' }).click();
  await page.getByRole('button', { name: 'Empezar sesión' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Empuje A' })).toBeVisible();
  await expectNoHorizontalScroll(page);
  await page.getByRole('button', { name: 'Serie hecha' }).first().click();
  await expect(page.getByRole('button', { name: 'Hecha', exact: true })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Descanso' })).toBeVisible();

  await page.reload();
  await expect(page.getByRole('button', { name: 'Hecha', exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Terminar', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Resumen de la sesión' })).toBeVisible();
  await page.getByRole('button', { name: 'Guardar sesión' }).click();
  await expect(page.getByRole('heading', { level: 1, name: /Hola/u })).toBeVisible();
  await expect(page.getByText('Guardada en este teléfono. Se enviará cuando vuelva la señal.')).toBeVisible();

  // Corregir la sesión del historial sin red (CA-33) y ver los créditos (CA-11).
  await page.getByRole('link', { name: 'Progreso' }).click();
  await page.getByRole('link', { name: /Empuje A/u }).first().click();
  await page.getByRole('button', { name: 'Corregir sesión' }).click();
  await page.getByRole('textbox', { name: 'Peso (kg)' }).first().fill('42,5');
  await page.getByRole('textbox', { name: 'Peso (kg)' }).first().blur();
  await expectNoHorizontalScroll(page);
  await page.getByRole('button', { name: 'Listo' }).click();
  await expect(page.getByText(/42,5 kg/u).first()).toBeVisible();

  await page.getByRole('link', { name: 'Hoy' }).click();
  await page.getByRole('link', { name: /Cuenta/u }).click();
  await page.getByRole('link', { name: /Créditos/u }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Créditos' })).toBeVisible();
  await expectNoHorizontalScroll(page);

  await context.setOffline(false);
  expect(problems.filter((p) => !p.includes('Failed to load resource') && !p.includes('ERR_INTERNET_DISCONNECTED')).join('\n')).toBe('');
});

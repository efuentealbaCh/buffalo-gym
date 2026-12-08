import { expect, test } from '@playwright/test';
import { createOwner, expectNoHorizontalScroll, watchConsole } from './helpers';

test('aceptar una solicitud, compartir con consentimiento y comparar, con la CSP de producción', async ({ page }, info) => {
  const problems = watchConsole(page);
  await createOwner(page);
  // Segunda persona y su solicitud en la API simulada, editada fuera de la app para que esta no la sobrescriba.
  await page.goto('/icons/icon-192.png');
  await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem('bg.mock.db')!);
    const friend = { ...state.users[0], id: crypto.randomUUID(), username: 'beto', displayName: 'Beto', role: 'member', deviceIds: [] };
    state.users.push(friend);
    state.sharing.connections.push({
      id: crypto.randomUUID(),
      a: friend.id,
      b: state.users[0].id,
      active: false,
      createdAt: new Date().toISOString(),
      sharing: {},
    });
    localStorage.setItem('bg.mock.db', JSON.stringify(state));
  });
  // El visor de imágenes del navegador aplica estilos propios que la CSP bloquea: no son de la app.
  problems.length = 0;
  await page.goto('/amigos');
  await page.getByRole('button', { name: 'Revisar solicitud' }).click();
  await page.getByRole('button', { name: 'Aceptar conexión' }).click();
  await page.getByRole('link', { name: /Beto/ }).click();

  const records = page.getByRole('switch', { name: /^Récords/ });
  await expect(records).not.toBeChecked();
  await records.click();
  await page.getByRole('button', { name: 'Sí, compartir' }).click();
  await expect(records).toBeChecked();
  await expectNoHorizontalScroll(page);
  await page.screenshot({ path: info.outputPath('connection.png'), fullPage: true });

  await page.getByRole('link', { name: 'Comparar con Beto' }).click();
  await expect(page.getByRole('list', { name: 'Sesiones por semana, últimas 4 semanas' })).toBeVisible();
  await page.getByRole('button', { name: 'Elegir ejercicio' }).click();
  await page.getByRole('button', { name: /Press de banca con barra/ }).click();
  await expect(page.getByText('Beto no comparte sus récords contigo.')).toBeVisible();
  await expectNoHorizontalScroll(page);
  await page.screenshot({ path: info.outputPath('compare.png'), fullPage: true });
  expect(problems).toEqual([]);
});

import { expect, test } from '@playwright/test';
import { createOwner, watchConsole } from './helpers';

test('un cambio sin conexión queda pendiente y se envía solo al volver la red', async ({ page, context }) => {
  const problems = watchConsole(page);
  await createOwner(page);
  await page.getByRole('link', { name: 'Cuenta y ajustes' }).click();
  const status = page.getByRole('status', { name: 'Estado de sincronización' });
  await expect(status).toContainText('Sincronizado');

  await context.setOffline(true);
  await page.getByRole('radio', { name: 'Claro' }).check();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(status).toContainText('Sin conexión');
  await expect(status).toContainText('1 cambio por sincronizar');

  await context.setOffline(false);
  await expect(status).toContainText('Sincronizado', { timeout: 20_000 });
  await expect(status).not.toContainText('por sincronizar');

  // El tema sigue aplicado tras recargar (viene de los ajustes guardados).
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  expect(problems.filter((p) => !/Failed to load resource|net::ERR/u.test(p))).toEqual([]);
});

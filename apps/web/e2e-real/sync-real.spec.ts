import { type Page, expect, test } from '@playwright/test';

// Paso 16c contra la API REAL: un ajuste hecho sin conexión se envía al volver la red y llega a otro dispositivo
// (contexto nuevo, sin datos locales). Usa la cuenta de dueño de real-api.spec (o la crea si la base está vacía).
const SETUP_CODE = process.env.SETUP_CODE ?? '';
const OWNER = { name: 'Dueña', username: 'dueno', password: 'clave-larga-1' };

test.skip(!SETUP_CODE, 'Define SETUP_CODE (se lee del .env con test:e2e:real).');

async function enter(page: Page) {
  const status = await (await page.request.get('/api/auth/status')).json();
  if (status.setupRequired) {
    await page.goto('/primer-acceso');
    await page.getByLabel('Código de instalación').fill(SETUP_CODE);
    await page.getByLabel('Nombre visible').fill(OWNER.name);
    await page.getByLabel('Nombre de usuario').fill(OWNER.username);
    await page.getByLabel('Contraseña', { exact: true }).fill(OWNER.password);
    for (const box of await page.getByRole('checkbox').all()) await box.check();
    await page.getByRole('button', { name: 'Crear cuenta' }).click();
  } else {
    await page.goto('/ingresar');
    await page.getByLabel('Nombre de usuario').fill(OWNER.username);
    await page.getByLabel('Contraseña', { exact: true }).fill(OWNER.password);
    await page.getByRole('button', { name: 'Ingresar' }).click();
  }
  await expect(page.getByRole('heading', { level: 1, name: `Hola, ${OWNER.name}` })).toBeVisible();
}

test('un cambio sin conexión se sincroniza y aparece en otro dispositivo', async ({ page, context, browser }) => {
  await enter(page);
  await page.getByRole('link', { name: 'Cuenta y ajustes' }).click();
  const status = page.getByRole('status', { name: 'Estado de sincronización' });
  await expect(status).toContainText('Sincronizado');
  await page.getByRole('radio', { name: 'Oscuro' }).check();
  await expect(status).toContainText('Sincronizado', { timeout: 30_000 });

  await context.setOffline(true);
  await page.getByRole('radio', { name: 'Claro' }).check();
  await expect(status).toContainText('Sin conexión');
  await expect(status).toContainText('1 cambio por sincronizar');
  await context.setOffline(false);
  await expect(status).toContainText('Sincronizado', { timeout: 30_000 });
  await expect(status).not.toContainText('por sincronizar');

  const other = await browser.newContext();
  const second = await other.newPage();
  await enter(second);
  await expect(second.locator('html')).toHaveAttribute('data-theme', 'light', { timeout: 30_000 });
  await other.close();

  // Se deja el tema como estaba para no alterar otros specs.
  await page.getByRole('radio', { name: 'Oscuro' }).check();
  await expect(status).toContainText('Sincronizado', { timeout: 30_000 });
});

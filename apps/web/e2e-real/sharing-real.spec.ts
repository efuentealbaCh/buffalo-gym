import { type Page, expect, test } from '@playwright/test';

// Paso 16d contra la API REAL con dos personas. Necesita la base sin usuarios o la cuenta de dueño de los otros specs.
const SETUP_CODE = process.env.SETUP_CODE ?? '';
const OWNER = { name: 'Dueña', username: 'dueno', password: 'clave-larga-1' };
const FRIEND = { name: 'Beto', username: `beto${Date.now() % 1_000_000}`, password: 'clave-larga-2' };

test.skip(!SETUP_CODE, 'Define SETUP_CODE (se lee del .env con test:e2e:real).');

async function fillAccount(page: Page, who: typeof OWNER) {
  await page.getByLabel('Nombre visible').fill(who.name);
  await page.getByLabel('Nombre de usuario').fill(who.username);
  await page.getByLabel('Contraseña', { exact: true }).fill(who.password);
  for (const box of await page.getByRole('checkbox').all()) await box.check();
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  await expect(page.getByRole('heading', { level: 1, name: `Hola, ${who.name}` })).toBeVisible();
}

test('invitar, aceptar, compartir, comparar y revocar', async ({ page, browser }, info) => {
  // Dos personas y muchas pantallas: no cabe en el minuto por defecto.
  test.setTimeout(180_000);
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (msg) => msg.text().includes('Content Security Policy') && problems.push(msg.text()));

  const status = await (await page.request.get('/api/auth/status')).json();
  if (status.setupRequired) {
    await page.goto('/primer-acceso');
    await page.getByLabel('Código de instalación').fill(SETUP_CODE);
    await fillAccount(page, OWNER);
  } else {
    await page.goto('/ingresar');
    await page.getByLabel('Nombre de usuario').fill(OWNER.username);
    await page.getByLabel('Contraseña', { exact: true }).fill(OWNER.password);
    await page.getByRole('button', { name: 'Ingresar' }).click();
    await expect(page.getByRole('heading', { level: 1, name: `Hola, ${OWNER.name}` })).toBeVisible();
  }
  const origin = new URL(page.url()).origin;
  const invitation = await (await page.request.post('/api/invitations', { data: {}, headers: { Origin: origin } })).json();

  const other = await browser.newContext();
  const friend = await other.newPage();
  await friend.goto(`/registro?codigo=${invitation.code}`);
  const code = friend.getByLabel('Código de invitación');
  if (!(await code.inputValue())) await code.fill(invitation.code);
  await fillAccount(friend, FRIEND);

  await page.goto('/amigos');
  await page.getByRole('button', { name: 'Invitar a un amigo' }).click();
  await page.getByLabel('Nombre de usuario exacto').fill(FRIEND.username);
  await page.getByRole('button', { name: 'Enviar solicitud' }).click();
  await expect(page.getByText('Esperando respuesta')).toBeVisible();

  await friend.goto('/amigos');
  await friend.getByRole('button', { name: 'Revisar solicitud' }).click();
  await friend.getByRole('button', { name: 'Aceptar conexión' }).click();
  await friend.getByRole('link', { name: /Dueña/ }).click();
  for (const name of [/^Récords/, /^Constancia/]) {
    await friend.getByRole('switch', { name }).click();
    await friend.getByRole('button', { name: 'Sí, compartir' }).click();
    await expect(friend.getByRole('switch', { name })).toBeChecked();
  }
  await friend.getByRole('button', { name: 'Ocultar un ejercicio' }).click();
  await friend.getByRole('dialog').locator('li button').first().click();
  await expect(friend.getByRole('switch')).toHaveCount(3);

  await page.goto('/amigos');
  await page.getByRole('link', { name: new RegExp(FRIEND.name) }).first().click();
  await page.getByRole('link', { name: `Comparar con ${FRIEND.name}` }).click();
  await expect(page.getByRole('list', { name: 'Sesiones por semana, últimas 4 semanas' })).toContainText('Beto: 0');
  await page.getByRole('button', { name: 'Elegir ejercicio' }).click();
  await page.getByRole('dialog').locator('li button').first().click();
  await expect(page.getByRole('heading', { level: 1, name: `Tú y ${FRIEND.name}` })).toBeVisible();
  await expect(page.getByText('Aún no hay datos de este ejercicio para comparar.')).toBeVisible();
  await page.screenshot({ path: info.outputPath('compare-real.png'), fullPage: true });

  await friend.getByRole('button', { name: 'Dejar de compartir o eliminar la conexión' }).click();
  await friend.getByRole('button', { name: 'Terminar conexión' }).click();
  await friend.getByRole('button', { name: 'Terminar', exact: true }).click();
  await expect(friend).toHaveURL(/\/amigos$/);
  await page.getByRole('button', { name: 'Actualizar comparación' }).click();
  await expect(page.getByRole('heading', { name: `${FRIEND.name} dejó de compartir` })).toBeVisible();
  await page.goto('/amigos');
  await expect(page.getByText(`${FRIEND.name} dejó de compartir.`)).toBeVisible();
  await page.goto('/amigos/registro');
  await expect(page.getByRole('list', { name: 'Registro de compartición' })).toContainText(`Terminó la conexión con ${FRIEND.name}`);
  expect(problems).toEqual([]);
  await other.close();
});

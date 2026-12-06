import { type Page, expect, test } from '@playwright/test';

// Flujos de la fase 1 contra la API REAL (Postgres limpio). Se ejecutan en serie y comparten estado.
const SETUP_CODE = process.env.SETUP_CODE ?? '';
const OWNER = { name: 'Dueña', username: 'dueno', password: 'clave-larga-1' };
const MEMBER = { name: 'Ana', username: 'ana', password: 'otra-clave-1' };

test.describe.configure({ mode: 'serial' });
test.skip(!SETUP_CODE, 'Define SETUP_CODE (se lee del .env con test:e2e:real).');

function watch(page: Page) {
  const problems: string[] = [];
  // Los 4xx esperados de los flujos de error salen como «Failed to load resource»; no son un fallo.
  page.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && !m.text().startsWith('Failed to load resource') && problems.push(`${m.type()}: ${m.text()}`));
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
  return problems;
}

async function fillAccount(page: Page, { name, username, password }: { name: string; username: string; password: string }) {
  await page.getByLabel('Nombre visible').fill(name);
  await page.getByLabel('Nombre de usuario').fill(username);
  await page.getByLabel('Contraseña', { exact: true }).fill(password);
  for (const box of await page.getByRole('checkbox').all()) await box.check();
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
}

async function login(page: Page, username: string, password: string) {
  await page.goto('/ingresar');
  await page.getByLabel('Nombre de usuario').fill(username);
  await page.getByLabel('Contraseña', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Ingresar' }).click();
}

/** Ingreso correcto: espera a salir de /ingresar antes de seguir (evita cancelar la petición con otra navegación). */
async function loginOk(page: Page, username: string, password: string) {
  await login(page, username, password);
  await page.waitForURL((url) => !url.pathname.startsWith('/ingresar'));
}

async function logout(page: Page) {
  await page.goto('/cuenta');
  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Ingresar' })).toBeVisible();
}

let inviteLink = '';
let tempPassword = '';

test('primer acceso: un código incorrecto se marca; con SETUP_CODE crea al dueño con los términos aceptados', async ({ page }) => {
  const problems = watch(page);
  await page.goto('/primer-acceso');
  await page.getByLabel('Código de instalación').fill('incorrecto-123');
  await fillAccount(page, OWNER);
  await expect(page.getByText('El código de instalación no es válido')).toBeVisible();

  await page.getByLabel('Código de instalación').fill(SETUP_CODE);
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  await expect(page.getByRole('heading', { level: 1, name: `Hola, ${OWNER.name}` })).toBeVisible();
  // Con los términos aceptados no se pide aceptar de nuevo al recargar.
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: `Hola, ${OWNER.name}` })).toBeVisible();
  expect(problems).toEqual([]);
});

test('el primer acceso ya no se ofrece y un segundo intento dice que hay dueño', async ({ page }) => {
  await page.goto('/ingresar');
  await expect(page.getByRole('link', { name: /primer acceso|dueño/i })).toHaveCount(0);
  await page.goto('/primer-acceso');
  await page.getByLabel('Código de instalación').fill(SETUP_CODE);
  await fillAccount(page, { ...OWNER, username: 'otro' });
  await expect(page.getByRole('alert')).toContainText('ya tiene dueño');
});

test('ingreso: clave incorrecta no revela nada; la correcta entra; cerrar sesión vuelve al ingreso', async ({ page }) => {
  await login(page, OWNER.username, 'incorrecta-1');
  await expect(page.getByRole('alert')).toHaveText('Usuario o contraseña incorrectos.');
  await page.getByLabel('Contraseña', { exact: true }).fill(OWNER.password);
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page.getByRole('heading', { level: 1, name: `Hola, ${OWNER.name}` })).toBeVisible();
  await logout(page);
});

test('administración: crear invitación, revocar y crear otra, tope de cuentas', async ({ page }) => {
  const problems = watch(page);
  await loginOk(page, OWNER.username, OWNER.password);
  await expect(page.getByRole('heading', { level: 1, name: `Hola, ${OWNER.name}` })).toBeVisible();
  await page.goto('/admin');
  await expect(page.getByRole('heading', { level: 1, name: 'Invitaciones y usuarios' })).toBeVisible();
  await expect(page.getByText('1 de 10')).toBeVisible();

  await page.getByRole('button', { name: 'Invitar a alguien' }).click();
  await page.getByRole('button', { name: 'Crear invitación' }).click();
  await expect(page.getByTestId('invite-link')).toContainText('/registro?codigo=');
  await page.getByRole('button', { name: 'Cerrar' }).click();
  await expect(page.getByText('Pendiente', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Cancelar invitación' }).or(page.getByRole('button', { name: /Revocar|Retirar/ })).first().click();
  await expect(page.getByText('Pendiente', { exact: true })).toHaveCount(0);

  await page.getByRole('button', { name: 'Invitar a alguien' }).click();
  await page.getByRole('button', { name: 'Crear invitación' }).click();
  inviteLink = (await page.getByTestId('invite-link').textContent()) ?? '';
  expect(inviteLink).toContain('/registro?codigo=');
  await page.getByRole('button', { name: 'Cerrar' }).click();

  await page.getByRole('tab', { name: 'Usuarios' }).click();
  await expect(page.getByText('1 de 10')).toBeVisible();
  await page.getByRole('button', { name: 'Subir el tope' }).click();
  await expect(page.getByText('1 de 11')).toBeVisible();
  await page.getByRole('button', { name: 'Bajar el tope' }).click();
  await expect(page.getByText('1 de 10')).toBeVisible();
  expect(problems).toEqual([]);
  await logout(page);
});

test('alta de miembro con la invitación: términos aceptados y la invitación queda usada', async ({ page }) => {
  const problems = watch(page);
  await page.goto(new URL(inviteLink).pathname + new URL(inviteLink).search);
  await fillAccount(page, MEMBER);
  await expect(page.getByRole('heading', { level: 1, name: `Hola, ${MEMBER.name}` })).toBeVisible();
  await page.goto('/admin');
  await expect(page.getByRole('heading', { name: 'Solo el dueño puede ver esto' })).toBeVisible();
  await logout(page);

  await page.goto(new URL(inviteLink).pathname + new URL(inviteLink).search);
  await fillAccount(page, { ...MEMBER, name: 'Bea', username: 'bea' });
  await expect(page.getByRole('alert').filter({ hasText: 'Esta invitación ya se usó' })).toBeVisible();
  expect(problems).toEqual([]);
});

test('restablecer clave: la persona debe cambiarla antes de seguir', async ({ page }) => {
  await loginOk(page, OWNER.username, OWNER.password);
  await page.goto('/admin');
  await page.getByRole('tab', { name: 'Usuarios' }).click();
  await page.getByRole('button', { name: 'Restablecer contraseña' }).click();
  await page.getByRole('button', { name: 'Restablecer', exact: true }).click();
  tempPassword = (await page.getByTestId('temp-password').textContent()) ?? '';
  expect(tempPassword.length).toBeGreaterThan(7);
  await page.getByRole('button', { name: 'Cerrar' }).click();
  await logout(page);

  await loginOk(page, MEMBER.username, tempPassword);
  await expect(page.getByRole('heading', { level: 1, name: 'Cambiar contraseña' })).toBeVisible();
  await page.goto('/ejercicios');
  await expect(page.getByRole('heading', { level: 1, name: 'Cambiar contraseña' })).toBeVisible();
  await page.getByLabel('Contraseña actual').fill(tempPassword);
  await page.getByLabel('Contraseña nueva').fill('nueva-clave-99');
  await page.getByRole('button', { name: 'Cambiar contraseña' }).click();
  await expect(page.getByRole('heading', { level: 1, name: `Hola, ${MEMBER.name}` })).toBeVisible();
  await logout(page);
});

test('desactivar y reactivar una cuenta', async ({ page }) => {
  await loginOk(page, OWNER.username, OWNER.password);
  await page.goto('/admin');
  await page.getByRole('tab', { name: 'Usuarios' }).click();
  await page.getByRole('button', { name: 'Desactivar', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Desactivar' }).click();
  await expect(page.getByText('Desactivada')).toBeVisible();
  await logout(page);
  await login(page, MEMBER.username, 'nueva-clave-99');
  await expect(page.getByRole('alert')).toContainText('desactivada');
  await loginOk(page, OWNER.username, OWNER.password);
  await page.goto('/admin');
  await page.getByRole('tab', { name: 'Usuarios' }).click();
  await page.getByRole('button', { name: 'Reactivar' }).click();
  await expect(page.getByText('Desactivada')).toHaveCount(0);
  await logout(page);
});

test('demasiados intentos: el aviso usa el tiempo real de Retry-After', async ({ page }) => {
  let message = '';
  for (let i = 0; i < 14 && !message.includes('Demasiados'); i++) {
    await login(page, 'fantasma', `mala-clave-${i}`);
    message = (await page.getByRole('alert').textContent()) ?? '';
  }
  expect(message).toMatch(/^Demasiados intentos\. Espera \d+ (segundos?|minutos?|horas?) y vuelve a probar\.$/);
  test.info().annotations.push({ type: 'mensaje', description: message });
});

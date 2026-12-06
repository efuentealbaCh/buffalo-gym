import { expect, test } from '@playwright/test';
import { createOwner, expectNoHorizontalScroll, fillAccount, watchConsole } from './helpers';

test('flujo completo: dueño, invitación, cierre de sesión, registro por enlace y acceso de miembro', async ({ page }) => {
  const problems = watchConsole(page);
  await createOwner(page);
  await expectNoHorizontalScroll(page);

  // El dueño invita desde Administración.
  await page.getByRole('link', { name: 'Cuenta y ajustes' }).click();
  await page.getByRole('link', { name: /Invitaciones y usuarios/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Invitaciones y usuarios' })).toBeVisible();
  await expect(page.getByText('1 de 10')).toBeVisible();
  await page.getByRole('button', { name: 'Invitar a alguien' }).click();
  await page.getByRole('button', { name: 'Crear invitación' }).click();
  const link = (await page.getByTestId('invite-link').textContent()) ?? '';
  expect(link).toContain('/registro?codigo=bg-');
  await page.getByRole('button', { name: 'Cerrar' }).click();
  await expect(page.getByText('Pendiente', { exact: true })).toBeVisible();

  // Cierra sesión.
  await page.getByRole('link', { name: 'Volver' }).click();
  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Ingresar' })).toBeVisible();

  // La persona invitada abre el enlace y crea su cuenta.
  await page.goto(new URL(link).pathname + new URL(link).search);
  await expect(page.getByLabel('Código de invitación')).toHaveValue(/^bg-/);
  await fillAccount(page, { name: 'Ana', username: 'ana', password: 'otra-clave-1' });
  await expect(page.getByRole('heading', { level: 1, name: 'Hola, Ana' })).toBeVisible();
  await page.getByRole('link', { name: 'Cuenta y ajustes' }).click();
  await expect(page.getByRole('link', { name: /Invitaciones y usuarios/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Cerrar sesión' }).click();

  // Reusar el enlace: ya se usó.
  await page.goto(new URL(link).pathname + new URL(link).search);
  await fillAccount(page, { name: 'Bea', username: 'bea', password: 'otra-clave-1' });
  await expect(page.getByRole('alert').filter({ hasText: 'Esta invitación ya se usó' })).toBeVisible();

  expect(problems).toEqual([]);
});

test('ingreso solo con teclado y errores accesibles', async ({ page }) => {
  await createOwner(page);
  await page.getByRole('link', { name: 'Cuenta y ajustes' }).click();
  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Ingresar' })).toBeFocused();

  await page.keyboard.press('Tab');
  await expect(page.getByLabel('Nombre de usuario')).toBeFocused();
  await page.keyboard.type('dueno');
  await page.keyboard.press('Tab');
  await page.keyboard.type('mala-clave');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('alert')).toHaveText('Usuario o contraseña incorrectos.');

  await page.getByLabel('Contraseña', { exact: true }).fill('clave-larga-1');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: 'Hola, Dueña' })).toBeVisible();
});

test('las pantallas públicas no desbordan en horizontal y los términos se leen sin sesión', async ({ page }) => {
  for (const path of ['/ingresar', '/registro', '/primer-acceso', '/legal/terminos', '/legal/privacidad']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expectNoHorizontalScroll(page);
  }
  await expect(page.getByText('Borrador: requiere revisión de un abogado humano.')).toBeVisible();
});

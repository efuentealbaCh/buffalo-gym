import { type Page, expect, test } from '@playwright/test';
import { createOwner, fillAccount } from './helpers';

const names = (page: Page) => page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name ?? ''));

/** Pestaña 1: la dueña invita; una segunda pestaña queda abierta como ella; la primera cierra sesión e ingresa Ana. */
async function ownerThenAna(page: Page, other: Page) {
  await createOwner(page);
  await page.getByRole('link', { name: 'Cuenta y ajustes' }).click();
  await page.getByRole('link', { name: /Invitaciones y usuarios/ }).click();
  await page.getByRole('button', { name: 'Invitar a alguien' }).click();
  await page.getByRole('button', { name: 'Crear invitación' }).click();
  const link = new URL((await page.getByTestId('invite-link').textContent()) ?? '');
  await page.getByRole('button', { name: 'Cerrar' }).click();
  const ownerDb = (await names(page)).find((n) => n.startsWith('bg-user-'));
  expect(ownerDb).toBeTruthy();

  await other.goto('/');
  await expect(other.getByRole('heading', { level: 1, name: 'Hola, Dueña' })).toBeVisible();

  await page.getByRole('link', { name: 'Volver' }).click();
  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Ingresar' })).toBeVisible();
  return { ownerDb: ownerDb ?? '', enterAna: async () => {
    await page.goto(link.pathname + link.search);
    await fillAccount(page, { name: 'Ana', username: 'ana', password: 'otra-clave-1' });
    await expect(page.getByRole('heading', { level: 1, name: 'Hola, Ana' })).toBeVisible();
  } };
}

test('sin aviso entre pestañas, el cierre de la base basta: la otra pestaña no reabre la base de la dueña (A1)', async ({ page, context }) => {
  const other = await context.newPage();
  await other.addInitScript(() => {
    Reflect.deleteProperty(window, 'BroadcastChannel');
  });
  const { ownerDb, enterAna } = await ownerThenAna(page, other);
  await expect(other.getByRole('heading', { level: 1, name: 'Ingresar' })).toBeVisible();
  await enterAna();
  await other.waitForTimeout(500);
  expect(await names(other)).not.toContain(ownerDb);
});

test('con aviso entre pestañas, la otra pestaña pasa a la cuenta nueva sin tocar la base anterior (A1)', async ({ page, context }) => {
  const other = await context.newPage();
  const { ownerDb, enterAna } = await ownerThenAna(page, other);
  await enterAna();
  await expect(other.getByRole('heading', { level: 1, name: 'Hola, Ana' })).toBeVisible();
  await other.waitForTimeout(500);
  expect(await names(other)).not.toContain(ownerDb);
});

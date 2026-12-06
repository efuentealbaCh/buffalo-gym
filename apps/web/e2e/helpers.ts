import { type Page, expect } from '@playwright/test';

export const SETUP_CODE = 'dev-setup-code';

/** Errores de consola y violaciones de CSP (la CSP de producción se aplica en `vite preview`). */
export function watchConsole(page: Page) {
  const problems: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error' || msg.type() === 'warning') problems.push(`${msg.type()}: ${msg.text()}`);
  });
  page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`));
  return problems;
}

export async function createOwner(page: Page, { name = 'Dueña', username = 'dueno', password = 'clave-larga-1' } = {}) {
  await page.goto('/primer-acceso');
  await page.getByLabel('Código de instalación').fill(SETUP_CODE);
  await fillAccount(page, { name, username, password });
  await expect(page.getByRole('heading', { level: 1, name: `Hola, ${name}` })).toBeVisible();
}

export async function fillAccount(page: Page, { name, username, password }: { name: string; username: string; password: string }) {
  await page.getByLabel('Nombre visible').fill(name);
  await page.getByLabel('Nombre de usuario').fill(username);
  await page.getByLabel('Contraseña', { exact: true }).fill(password);
  for (const box of await page.getByRole('checkbox').all()) await box.check();
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
}

/** Sin desplazamiento horizontal (sistema de diseño §8.12). */
export async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

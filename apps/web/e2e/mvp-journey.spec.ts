import { type Page, expect, test } from '@playwright/test';
import { createOwner, fillAccount, watchConsole } from './helpers';

// Recorrido del MVP (paso 17b) contra la API simulada: dueño → invitación → miembro → rutina → sesión sin
// conexión → sync → conexión → comparar → revocar. La API simulada vive en el navegador, así que las dos
// personas se turnan en él. La versión con dos dispositivos y servidor real: `e2e-real/z-mvp-journey.spec.ts`.
const OWNER = { name: 'Dueña', username: 'dueno', password: 'clave-larga-1' };
const MEMBER = { name: 'Zulema', username: 'zulema', password: 'clave-larga-3' };
const EXERCISE = 'Press de banca con barra';
const SECRET_NOTE = 'nota reservada 🦬';

async function logout(page: Page) {
  await page.goto('/cuenta');
  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Ingresar' })).toBeVisible();
}

async function switchTo(page: Page, who: typeof OWNER) {
  await logout(page);
  await page.getByLabel('Nombre de usuario').fill(who.username);
  await page.getByLabel('Contraseña', { exact: true }).fill(who.password);
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page.getByRole('heading', { level: 1, name: `Hola, ${who.name}` })).toBeVisible();
}

test('recorrido del MVP: invitar, entrenar sin conexión, sincronizar, comparar y revocar', async ({ page, context }) => {
  const problems = watchConsole(page);
  await createOwner(page);
  await page.goto('/admin');
  await page.getByRole('button', { name: 'Invitar a alguien' }).click();
  await page.getByRole('button', { name: 'Crear invitación' }).click();
  const link = new URL((await page.getByTestId('invite-link').textContent())!);
  await page.getByRole('button', { name: 'Cerrar' }).click();
  await logout(page);

  await page.goto(link.pathname + link.search);
  await fillAccount(page, MEMBER);
  await expect(page.getByRole('heading', { level: 1, name: `Hola, ${MEMBER.name}` })).toBeVisible();
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);
  await page.getByRole('link', { name: 'Ejercicios' }).click();
  await expect(page.getByText('18 ejercicios')).toBeVisible();

  await page.getByRole('link', { name: 'Rutinas' }).click();
  await page.getByRole('link', { name: 'Crear mi primera rutina' }).click();
  await page.getByLabel('Nombre de la rutina').fill('Empuje reservado');
  await page.getByRole('button', { name: 'Agregar ejercicio' }).click();
  await page.getByRole('dialog').getByRole('searchbox').fill(EXERCISE);
  await page.getByRole('dialog').getByRole('button', { name: new RegExp(EXERCISE) }).click();
  await page.getByRole('button', { name: 'Guardar rutina' }).click();
  await expect(page.getByText('Empuje reservado')).toBeVisible();

  await context.setOffline(true);
  await page.getByRole('link', { name: 'Hoy' }).click();
  await page.getByRole('button', { name: 'Empezar sesión' }).click();
  const weight = page.getByLabel('Peso (kg)', { exact: true }).first();
  await weight.fill('63,75');
  await weight.blur();
  // El peso queda escrito antes de marcar la serie (ver el bug en set-edit-race.test.tsx).
  await expect(weight).toHaveValue('63,75');
  await page.getByRole('button', { name: 'Serie hecha' }).first().click();
  await expect(page.getByRole('button', { name: 'Hecha', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Terminar', exact: true }).click();
  await page.getByLabel('Notas de la sesión').fill(SECRET_NOTE);
  await page.getByRole('button', { name: 'Guardar sesión' }).click();
  await expect(page.getByText('Guardada en este teléfono. Se enviará cuando vuelva la señal.')).toBeVisible();

  await context.setOffline(false);
  await page.getByRole('link', { name: 'Cuenta y ajustes' }).click();
  const status = page.getByRole('status', { name: 'Estado de sincronización' });
  await expect(status).toContainText('Sincronizado', { timeout: 20_000 });
  await expect(status).not.toContainText('por sincronizar');

  await switchTo(page, OWNER);
  await page.goto('/amigos');
  await page.getByRole('button', { name: 'Invitar a un amigo' }).click();
  await page.getByLabel('Nombre de usuario exacto').fill(MEMBER.username);
  await page.getByRole('button', { name: 'Enviar solicitud' }).click();
  await expect(page.getByText('Esperando respuesta')).toBeVisible();

  await switchTo(page, MEMBER);
  await page.goto('/amigos');
  await page.getByRole('button', { name: 'Revisar solicitud' }).click();
  await page.getByRole('button', { name: 'Aceptar conexión' }).click();
  await page.getByRole('link', { name: new RegExp(OWNER.name) }).click();
  for (const name of [/^Récords/, /^Constancia/]) {
    const toggle = page.getByRole('switch', { name });
    await expect(toggle).not.toBeChecked();
    await toggle.click();
    await page.getByRole('button', { name: 'Sí, compartir' }).click();
    await expect(toggle).toBeChecked();
  }

  await switchTo(page, OWNER);
  await page.goto('/amigos');
  await page.getByRole('link', { name: new RegExp(MEMBER.name) }).click();
  await page.getByRole('link', { name: `Comparar con ${MEMBER.name}` }).click();
  await page.getByRole('button', { name: 'Elegir ejercicio' }).click();
  await page.getByRole('dialog').getByRole('button', { name: new RegExp(EXERCISE) }).click();
  await expect(page.getByRole('row', { name: /Mayor peso/ })).toContainText('63,75 kg');
  await expect(page.getByRole('list', { name: 'Sesiones por semana, últimas 4 semanas' })).toContainText(`${MEMBER.name}: 1`);
  await expect(page.getByText(SECRET_NOTE)).toHaveCount(0);
  await expect(page.getByText('Empuje reservado')).toHaveCount(0);

  await switchTo(page, MEMBER);
  await page.goto('/amigos');
  await page.getByRole('link', { name: new RegExp(OWNER.name) }).click();
  await page.getByRole('button', { name: 'Dejar de compartir o eliminar la conexión' }).click();
  await page.getByRole('button', { name: 'Terminar conexión' }).click();
  await page.getByRole('button', { name: 'Terminar', exact: true }).click();
  await expect(page).toHaveURL(/\/amigos$/);

  await switchTo(page, OWNER);
  await page.goto('/amigos');
  await expect(page.getByText(`${MEMBER.name} dejó de compartir.`)).toBeVisible();
  await expect(page.getByRole('link', { name: new RegExp(MEMBER.name) })).toHaveCount(0);
  // Cada `goto` con sesión cerrada responde 401: el navegador lo anota; no es un fallo de la app.
  expect(problems.filter((p) => !/Failed to load resource|net::ERR/u.test(p))).toEqual([]);
});

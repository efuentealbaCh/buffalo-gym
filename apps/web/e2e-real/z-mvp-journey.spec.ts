import { type Browser, type Page, expect, test } from '@playwright/test';

// Recorrido completo del MVP contra la API REAL, con dos personas en dos dispositivos (paso 17b):
// dueño → invitación → miembro → rutina → sesión sin conexión → sync → conexión → comparar → revocar.
// Necesita el catálogo importado (`pnpm catalog:import -- --source own`). Se llama «z-» para correr después de
// `real-api.spec`, que exige la base sin usuarios; este crea la cuenta de dueño solo si falta.
const SETUP_CODE = process.env.SETUP_CODE ?? '';
const OWNER = { name: 'Dueña', username: 'dueno', password: 'clave-larga-1' };
const suffix = Date.now() % 1_000_000;
const MEMBER = { name: `Zulema${suffix}`, username: `zulema${suffix}`, password: 'clave-larga-3' };
const EXERCISE = 'Press de banca con barra';
const SECRETS = { routine: 'Rutina reservada ñandú', note: 'nota reservada 🦬' };

test.skip(!SETUP_CODE, 'Define SETUP_CODE (se lee del .env con test:e2e:real).');

async function fillAccount(page: Page, who: typeof OWNER) {
  await page.getByLabel('Nombre visible').fill(who.name);
  await page.getByLabel('Nombre de usuario').fill(who.username);
  await page.getByLabel('Contraseña', { exact: true }).fill(who.password);
  for (const box of await page.getByRole('checkbox').all()) await box.check();
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  await expect(page.getByRole('heading', { level: 1, name: `Hola, ${who.name}` })).toBeVisible();
}

async function device(browser: Browser, problems: string[]) {
  const context = await browser.newContext();
  const page = await context.newPage();
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (msg) => msg.text().includes('Content Security Policy') && problems.push(msg.text()));
  return { context, page };
}

/** Todo lo que el navegador guarda de forma persistente: IndexedDB, localStorage y Cache Storage. */
function deviceStorage(page: Page) {
  return page.evaluate(async () => {
    const out: unknown[] = [{ ...localStorage }];
    for (const { name } of await indexedDB.databases()) {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open(name!);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      for (const store of Array.from(db.objectStoreNames)) {
        out.push(
          await new Promise((resolve, reject) => {
            const request = db.transaction(store).objectStore(store).getAll();
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
          }),
        );
      }
      db.close();
    }
    const cached: string[] = [];
    for (const name of await caches.keys()) {
      for (const request of await (await caches.open(name)).keys()) cached.push(request.url);
    }
    return { data: JSON.stringify(out), cached };
  });
}

test('del dueño a revocar: invitar, entrenar sin conexión, sincronizar, comparar y dejar de compartir', async ({ browser }, info) => {
  test.setTimeout(180_000);
  const problems: string[] = [];
  const owner = await device(browser, problems);
  const member = await device(browser, problems);

  await test.step('el dueño entra y crea una invitación desde Administración', async () => {
    const status = await (await owner.page.request.get('/api/auth/status')).json();
    if (status.setupRequired) {
      await owner.page.goto('/primer-acceso');
      await owner.page.getByLabel('Código de instalación').fill(SETUP_CODE);
      await fillAccount(owner.page, OWNER);
    } else {
      await owner.page.goto('/ingresar');
      await owner.page.getByLabel('Nombre de usuario').fill(OWNER.username);
      await owner.page.getByLabel('Contraseña', { exact: true }).fill(OWNER.password);
      await owner.page.getByRole('button', { name: 'Ingresar' }).click();
      await expect(owner.page.getByRole('heading', { level: 1, name: `Hola, ${OWNER.name}` })).toBeVisible();
    }
    await owner.page.goto('/admin');
    await owner.page.getByRole('button', { name: 'Invitar a alguien' }).click();
    await owner.page.getByRole('button', { name: 'Crear invitación' }).click();
  });
  const link = new URL((await owner.page.getByTestId('invite-link').textContent())!);

  await test.step('la persona invitada se registra y arma una rutina', async () => {
    await member.page.goto(link.pathname + link.search);
    await fillAccount(member.page, MEMBER);
    await member.page.evaluate(() => navigator.serviceWorker.ready);
    await member.page.reload();
    await expect.poll(() => member.page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);
    await member.page.getByRole('link', { name: 'Ejercicios' }).click();
    await expect(member.page.getByText(EXERCISE, { exact: true })).toBeVisible();

    await member.page.getByRole('link', { name: 'Rutinas' }).click();
    await member.page.getByRole('link', { name: 'Crear mi primera rutina' }).click();
    await member.page.getByLabel('Nombre de la rutina').fill(SECRETS.routine);
    await member.page.getByRole('button', { name: 'Agregar ejercicio' }).click();
    const dialog = member.page.getByRole('dialog');
    await dialog.getByRole('searchbox').fill(EXERCISE);
    await dialog.getByRole('button', { name: new RegExp(EXERCISE) }).first().click();
    await member.page.getByRole('button', { name: 'Guardar rutina' }).click();
    await expect(member.page.getByText(SECRETS.routine)).toBeVisible();
  });

  await test.step('entrena sin conexión y al volver la red se sincroniza', async () => {
    await member.context.setOffline(true);
    await member.page.getByRole('link', { name: 'Hoy' }).click();
    await member.page.getByRole('button', { name: 'Empezar sesión' }).click();
    await member.page.getByLabel('Peso (kg)', { exact: true }).first().fill('63,75');
    await member.page.getByLabel('reps', { exact: true }).first().fill('8');
    // Se espera el guardado antes de tocar el botón: si no, `setDone` pisa las repeticiones (bug documentado en
    // `src/features/workout/set-edit-race.test.tsx`). Al arreglarlo se puede quitar esta espera.
    await member.page.getByLabel('reps', { exact: true }).first().blur();
    await expect.poll(async () => (await deviceStorage(member.page)).data).toContain('"reps":8');
    await member.page.getByRole('button', { name: 'Serie hecha' }).first().click();
    await expect(member.page.getByRole('button', { name: 'Hecha', exact: true })).toBeVisible();
    await member.page.getByRole('button', { name: 'Terminar', exact: true }).click();
    await member.page.getByRole('textbox').fill(SECRETS.note);
    await member.page.getByRole('button', { name: 'Guardar sesión' }).click();
    await expect(member.page.getByText('Guardada en este teléfono. Se enviará cuando vuelva la señal.')).toBeVisible();

    await member.context.setOffline(false);
    await member.page.getByRole('link', { name: 'Cuenta y ajustes' }).click();
    const status = member.page.getByRole('status', { name: 'Estado de sincronización' });
    await expect(status).toContainText('Sincronizado');
    await expect(status).not.toContainText('por sincronizar');
    const pulled = JSON.stringify(await (await member.page.request.get('/api/sync/pull?cursor=0')).json());
    expect(pulled).toContain(SECRETS.note);
    expect(pulled).toContain('63.75');
  });

  await test.step('el dueño pide conectar; al aceptar no se comparte nada hasta activarlo', async () => {
    await owner.page.goto('/amigos');
    await owner.page.getByRole('button', { name: 'Invitar a un amigo' }).click();
    await owner.page.getByLabel('Nombre de usuario exacto').fill(MEMBER.username);
    await owner.page.getByRole('button', { name: 'Enviar solicitud' }).click();
    await expect(owner.page.getByText('Esperando respuesta')).toBeVisible();

    await member.page.goto('/amigos');
    await member.page.getByRole('button', { name: 'Revisar solicitud' }).click();
    await member.page.getByRole('button', { name: 'Aceptar conexión' }).click();
    await member.page.getByRole('link', { name: new RegExp(OWNER.name) }).click();
    for (const name of [/^Récords/, /^Constancia/]) await expect(member.page.getByRole('switch', { name })).not.toBeChecked();
  });

  const compared: string[] = [];
  owner.page.on('response', async (response) => {
    if (/\/api\/(compare|connections)/.test(response.url()) && response.ok() && response.status() !== 204) compared.push(await response.text());
  });

  await test.step('compartidos récords y constancia, el dueño compara', async () => {
    for (const name of [/^Récords/, /^Constancia/]) {
      await member.page.getByRole('switch', { name }).click();
      await member.page.getByRole('button', { name: 'Sí, compartir' }).click();
      await expect(member.page.getByRole('switch', { name })).toBeChecked();
    }
    await owner.page.goto('/amigos');
    await owner.page.getByRole('link', { name: new RegExp(MEMBER.name) }).click();
    await owner.page.getByRole('link', { name: `Comparar con ${MEMBER.name}` }).click();
    await owner.page.getByRole('button', { name: 'Elegir ejercicio' }).click();
    await owner.page.getByRole('dialog').getByRole('searchbox').fill(EXERCISE);
    await owner.page.getByRole('dialog').getByRole('button', { name: new RegExp(EXERCISE) }).first().click();
    await expect(owner.page.getByRole('row', { name: /Mayor peso/ })).toContainText('63,75 kg × 8');
    await expect(owner.page.getByRole('list', { name: 'Sesiones por semana, últimas 4 semanas' })).toContainText(`${MEMBER.name}: 1`);
    await owner.page.screenshot({ path: info.outputPath('journey-compare.png'), fullPage: true });

    // CA-56: ni notas ni rutinas, tampoco en las respuestas crudas.
    expect(compared.join('')).toContain('63.75'); // control: se capturaron las respuestas
    for (const secret of [...Object.values(SECRETS), 'startedAt', 'doneAt']) expect(compared.join('')).not.toContain(secret);
    // CA-57: nada de la otra persona queda guardado en este dispositivo, ni /api en la caché del service worker.
    const stored = await deviceStorage(owner.page);
    expect(stored.data).toContain(EXERCISE); // control: el volcado lee la base
    for (const needle of [MEMBER.name, '63.75', ...Object.values(SECRETS)]) expect(stored.data).not.toContain(needle);
    expect(stored.cached.filter((url) => url.includes('/api/'))).toEqual([]);
  });

  await test.step('sin conexión la comparación se retira de la pantalla', async () => {
    await owner.context.setOffline(true);
    await expect(owner.page.getByText(/Comparar necesita conexión/)).toBeVisible();
    await expect(owner.page.getByText('63,75 kg')).toHaveCount(0);
    await owner.context.setOffline(false);
  });

  await test.step('al terminar la conexión, el dueño deja de ver y recibe el aviso neutro', async () => {
    await expect(owner.page.getByRole('button', { name: 'Actualizar comparación' })).toBeVisible();
    await member.page.getByRole('button', { name: 'Dejar de compartir o eliminar la conexión' }).click();
    await member.page.getByRole('button', { name: 'Terminar conexión' }).click();
    await member.page.getByRole('button', { name: 'Terminar', exact: true }).click();
    await expect(member.page).toHaveURL(/\/amigos$/);

    await owner.page.getByRole('button', { name: 'Actualizar comparación' }).click();
    await expect(owner.page.getByRole('heading', { name: `${MEMBER.name} dejó de compartir` })).toBeVisible();
    await expect(owner.page.getByRole('table')).toHaveCount(0);
    await owner.page.goto('/amigos');
    await expect(owner.page.getByText(`${MEMBER.name} dejó de compartir.`)).toBeVisible();
  });

  await test.step('la exportación lleva el registro de lo compartido con fechas', async () => {
    await member.page.goto('/cuenta');
    await member.page.locator('#exportar').getByRole('button').first().click();
    const download = member.page.waitForEvent('download');
    await member.page.getByRole('dialog').getByRole('button', { name: /JSON/ }).click();
    const file = await (await download).createReadStream();
    let text = '';
    for await (const chunk of file) text += chunk;
    const data = JSON.parse(text) as { sharingLog: { event: string; at: string; counterpart: { displayName: string } | null }[] };
    const events = data.sharingLog.map((e) => e.event);
    for (const event of ['connection_accepted', 'grant_added', 'connection_revoked']) expect(events).toContain(event);
    expect(data.sharingLog.every((e) => !Number.isNaN(Date.parse(e.at)) && e.counterpart?.displayName === OWNER.name)).toBe(true);
  });

  expect(problems).toEqual([]);
  await owner.context.close();
  await member.context.close();
});

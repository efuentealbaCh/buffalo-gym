import 'fake-indexeddb/auto';
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { clearMeta } from '../../local-db/meta.ts';
import { listOutbox } from '../../local-db/outbox.ts';
import { openUserDb } from '../../local-db/user-db.ts';
import { defaultWriteDeps } from '../../local-db/writes.ts';
import { renderApp } from '../../test/render.tsx';
import { resetCatalogDb, seedOwner, withoutSync } from '../../test/seed.ts';
import { savePref } from '../user-data/settings.ts';

const EXERCISE = { id: '00000000-0000-4000-8000-000000000050', source: 'catalog' as const };
const DAY = 86_400_000;

beforeEach(async () => {
  await clearMeta();
  await resetCatalogDb();
});
afterEach(cleanup);

/** Un cambio sin enviar y el último envío bueno hace `days` días. */
async function seedPending(days: number) {
  const seeded = await seedOwner();
  const db = openUserDb(seeded.userId);
  await savePref(db, defaultWriteDeps, EXERCISE, { favorite: true });
  await db.syncState.put({ key: 'lastSuccessAt', value: new Date(Date.now() - days * DAY).toISOString() });
  return { ...seeded, db };
}

const status = () => screen.findByRole('status', { name: 'Estado de sincronización' });

describe('estado de sincronización en pantalla (CA-28, CA-31, CA-48)', () => {
  it('con cambios sin enviar y 8 días sin sincronizar avisa y ofrece exportar', async () => {
    const { mock } = await seedPending(8);
    await renderApp('/', withoutSync(mock.fetch));
    expect(await screen.findByText('Hace más de 7 días sin sincronizar. Conéctate para enviar tus cambios.')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Exportar mis datos' })).toBeTruthy();
    expect((await status()).textContent).toContain('1 cambio por sincronizar');
  });

  it('con 6 días sin sincronizar todavía no avisa', async () => {
    const { mock } = await seedPending(6);
    await renderApp('/', withoutSync(mock.fetch));
    await waitFor(async () => expect((await status()).textContent).toContain('1 cambio por sincronizar'));
    expect(screen.queryByText(/Hace más de 7 días/u)).toBeNull();
  });

  it('si la sesión caduca al enviar, lo dice y no pierde el cambio', async () => {
    const { mock, db } = await seedPending(0);
    const expired: typeof fetch = async (input, init) =>
      String(input).includes('/sync/')
        ? new Response(JSON.stringify({ error: { code: 'UNAUTHENTICATED', message: 'x' } }), { status: 401, headers: { 'content-type': 'application/json' } })
        : mock.fetch(input, init);
    const { router } = await renderApp('/', expired);
    await waitFor(() => expect(router.state.location.pathname).toBe('/ingresar'));
    expect(await screen.findByText('Tu sesión venció. Ingresa para enviar tus cambios.')).toBeTruthy();
    expect(await listOutbox(db)).toHaveLength(1);
  });

  it('lo que el servidor rechazó se puede revisar y descartar', async () => {
    const { mock, userId } = await seedOwner();
    const db = openUserDb(userId);
    await db.rejected.put({ mutationId: '00000000-0000-4000-8000-0000000000f1', entity: 'routine', id: EXERCISE.id, code: 'LIMIT_EXCEEDED', details: { limit: 'routines', max: 100 }, at: '2026-12-07T10:00:00.000Z' });
    await renderApp('/', mock.fetch);
    fireEvent.click(await screen.findByRole('button', { name: /1 cambio no se pudo enviar/u }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Rutina')).toBeTruthy();
    expect(dialog.textContent).toContain('100');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Descartar' }));
    expect(await within(dialog).findByText('No hay cambios por revisar.')).toBeTruthy();
    expect(await db.rejected.count()).toBe(0);
  });
});

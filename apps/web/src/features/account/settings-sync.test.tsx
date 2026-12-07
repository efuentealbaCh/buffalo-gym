import 'fake-indexeddb/auto';
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { listOutbox } from '../../local-db/outbox.ts';
import { clearMeta } from '../../local-db/meta.ts';
import { openUserDb } from '../../local-db/user-db.ts';
import { renderApp } from '../../test/render.tsx';
import { resetCatalogDb, seedOwner } from '../../test/seed.ts';
import { THEME_STORAGE_KEY } from '../theme/theme.ts';

beforeEach(async () => {
  await clearMeta();
  await resetCatalogDb();
  localStorage.clear();
  document.documentElement.removeAttribute('data-theme-pref');
});
afterEach(() => {
  cleanup();
  Object.defineProperty(navigator, 'onLine', { value: true, configurable: true });
});

/** Sin red el motor no envía: así se puede mirar el outbox sin que se vacíe a mitad de la prueba. */
const goOffline = () => Object.defineProperty(navigator, 'onLine', { value: false, configurable: true });

describe('unidades y tema sincronizados por usuario (CA-60, CA-76)', () => {
  it('lo que otro dispositivo guardó (lb y tema claro) llega con el pull y se aplica en esta cuenta', async () => {
    const { mock, api, userId } = await seedOwner();
    await api.sync.push({
      mutations: [
        {
          mutationId: '00000000-0000-4000-8000-000000000001',
          entity: 'userSettings',
          op: 'upsert',
          id: userId,
          clientUpdatedAt: '2026-12-07T10:00:00.000Z',
          data: { weightUnit: 'lb', theme: 'light', equipment: [], myGymEnabled: false },
        },
      ],
    });
    await renderApp('/cuenta', mock.fetch);
    await waitFor(() => expect(document.documentElement.dataset.themePref).toBe('light'));
    expect((screen.getByRole('radio', { name: 'lb' }) as HTMLInputElement).checked).toBe(true);
    expect((screen.getByRole('radio', { name: 'Claro' }) as HTMLInputElement).checked).toBe(true);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
  });

  it('elegir «Seguir al sistema» lo aplica y lo encola como upsert de ajustes (nunca delete)', async () => {
    const { mock, userId } = await seedOwner();
    await renderApp('/cuenta', mock.fetch);
    goOffline();
    fireEvent.click(await screen.findByRole('radio', { name: 'Seguir al sistema' }));
    const db = openUserDb(userId);
    await waitFor(async () => expect((await listOutbox(db)).filter((m) => m.entity === 'userSettings').length).toBeGreaterThan(0));
    const [mutation] = (await listOutbox(db)).filter((m) => m.entity === 'userSettings');
    expect(mutation).toMatchObject({ op: 'upsert', id: userId, data: { theme: 'system' } });
    expect(document.documentElement.dataset.themePref).toBe('system');
  });

  it('cambiar la unidad a lb se guarda en los ajustes y queda pendiente de enviar', async () => {
    const { mock, userId } = await seedOwner();
    await renderApp('/cuenta', mock.fetch);
    goOffline();
    fireEvent.click(await screen.findByRole('radio', { name: 'lb' }));
    const db = openUserDb(userId);
    await waitFor(async () => expect((await db.userSettings.get(userId))?.weightUnit).toBe('lb'));
    expect((await listOutbox(db)).find((m) => m.entity === 'userSettings')?.data).toMatchObject({ weightUnit: 'lb' });
  });

  it('un ajuste cambiado se envía solo a los pocos segundos y deja el outbox vacío', async () => {
    const { mock, api, userId } = await seedOwner();
    await renderApp('/cuenta', mock.fetch);
    fireEvent.click(await screen.findByRole('radio', { name: 'lb' }));
    const db = openUserDb(userId);
    await waitFor(async () => expect((await db.userSettings.get(userId))?.weightUnit).toBe('lb'));
    // Un cambio a la vez: la sincronización llega 2 s después de escribir (o antes con «Reintentar»).
    await waitFor(async () => expect((await api.sync.pull({ cursor: 0 })).changes.some((c) => c.entity === 'userSettings')).toBe(true), { timeout: 15_000 });
    expect(await listOutbox(db)).toEqual([]);
  }, 20_000);
});

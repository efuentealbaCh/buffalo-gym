import 'fake-indexeddb/auto';
import { cleanup, screen, waitFor } from '@testing-library/react';
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { clearMeta } from '../local-db/meta.ts';
import { openUserDb } from '../local-db/user-db.ts';
import { defaultWriteDeps } from '../local-db/writes.ts';
import { startWorkout } from '../features/workout/workout.ts';
import { renderApp } from '../test/render.tsx';
import { resetCatalogDb, seedOwner, withoutSync } from '../test/seed.ts';
import { setUpdateAvailable } from './update.ts';

beforeEach(async () => {
  await clearMeta();
  await resetCatalogDb();
});
afterEach(() => {
  setUpdateAvailable(false);
  cleanup();
});

describe('aviso de versión nueva', () => {
  it('aparece cuando hay una versión nueva y no hay sesión de entrenamiento activa', async () => {
    const { mock } = await seedOwner();
    await renderApp('/', withoutSync(mock.fetch));
    await screen.findByRole('heading', { level: 1, name: /Hola/u });
    act(() => setUpdateAvailable(true, () => undefined));
    expect(await screen.findByText('Hay una versión nueva')).toBeTruthy();
  });

  it('no aparece durante una sesión activa: no se ofrece recargar con series sin guardar (B5)', async () => {
    const { mock, userId } = await seedOwner();
    await startWorkout(openUserDb(userId), defaultWriteDeps, { routine: null, resolve: () => undefined });
    await renderApp('/sesion', withoutSync(mock.fetch));
    await screen.findByRole('heading', { level: 1 });
    act(() => setUpdateAvailable(true, () => undefined));
    await new Promise((r) => setTimeout(r, 200));
    expect(screen.queryByText('Hay una versión nueva')).toBeNull();
  });

  it('al terminar la sesión el aviso pendiente aparece', async () => {
    const { mock, userId } = await seedOwner();
    const db = openUserDb(userId);
    await startWorkout(db, defaultWriteDeps, { routine: null, resolve: () => undefined });
    await renderApp('/', withoutSync(mock.fetch));
    await screen.findByRole('heading', { level: 1, name: /Hola/u });
    act(() => setUpdateAvailable(true, () => undefined));
    await new Promise((r) => setTimeout(r, 200));
    expect(screen.queryByText('Hay una versión nueva')).toBeNull();
    await db.workouts.where('status').equals('active').modify({ status: 'finished', endedAt: new Date().toISOString() });
    await waitFor(() => expect(screen.getByText('Hay una versión nueva')).toBeTruthy());
  });
});

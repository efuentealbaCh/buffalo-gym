import 'fake-indexeddb/auto';
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { MOCK_CATALOG } from '../../api/mock/catalog-fixture.ts';
import { openCatalogDb, replaceCatalog } from '../../local-db/catalog-db.ts';
import { clearMeta } from '../../local-db/meta.ts';
import { listOutbox } from '../../local-db/outbox.ts';
import { openUserDb } from '../../local-db/user-db.ts';
import { applyWrites, defaultWriteDeps } from '../../local-db/writes.ts';
import { renderApp } from '../../test/render.tsx';
import { holdCatalogRead, resetCatalogDb, seedOwner, withoutSync } from '../../test/seed.ts';

beforeEach(async () => {
  await clearMeta();
  await resetCatalogDb();
  await replaceCatalog(openCatalogDb(), MOCK_CATALOG);
});
afterEach(cleanup);

async function pick(query: string, name: string) {
  fireEvent.click(await screen.findByRole('button', { name: 'Agregar ejercicio' }));
  const dialog = await screen.findByRole('dialog');
  fireEvent.change(within(dialog).getByRole('searchbox'), { target: { value: query } });
  fireEvent.click(await within(dialog).findByRole('button', { name: new RegExp(name, 'u') }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
}

describe('Rutinas (CA-16, CA-17)', () => {
  it('sin rutinas muestra el estado vacío con la acción para crear', async () => {
    const { mock } = await seedOwner();
    await renderApp('/rutinas', mock.fetch);
    expect(await screen.findByRole('heading', { name: 'Aún no tienes rutinas' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Crear mi primera rutina' }).getAttribute('href')).toBe('/rutinas/nueva');
  });

  it('no ofrece empezar una rutina mientras no lee los ejercicios: la sesión nunca nace vacía', async () => {
    const { mock, userId } = await seedOwner();
    const db = openUserDb(userId);
    const exerciseId = MOCK_CATALOG.exercises[0]?.id ?? '';
    await applyWrites(db, defaultWriteDeps, [
      { entity: 'routine', op: 'upsert', data: { id: '00000000-0000-4000-8000-0000000000b1', name: 'Empuje A', notes: null, position: 0, items: [{ exerciseId, exerciseSource: 'catalog', target: { sets: 2 }, restS: null }] } },
    ]);
    const release = await holdCatalogRead();
    try {
      await renderApp('/rutinas', mock.fetch);
      await screen.findByRole('heading', { level: 1, name: 'Rutinas' });
      // Margen para que la rutina (otra base, sin retener) ya se haya leído.
      await expect(screen.findByRole('button', { name: 'Empezar sesión' }, { timeout: 500 })).rejects.toThrow();
    } finally {
      await release();
    }
    fireEvent.click(await screen.findByRole('button', { name: 'Empezar sesión' }));
    await waitFor(async () => expect(await db.workouts.count()).toBe(1));
    expect(await db.workoutExercises.count()).toBe(1);
  });

  it('crea una rutina: valida, ordena los ejercicios, guarda local y encola la mutación', async () => {
    const { mock, userId } = await seedOwner();
    const { router } = await renderApp('/rutinas/nueva', withoutSync(mock.fetch));
    fireEvent.click(await screen.findByRole('button', { name: 'Guardar rutina' }));
    expect(await screen.findByText('Falta el nombre de la rutina.')).toBeTruthy();
    expect(screen.getByText('Agrega al menos un ejercicio.')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Nombre de la rutina'), { target: { value: 'Empuje A' } });
    await pick('press de banca', 'Press de banca con barra');
    await pick('dominadas', 'Dominadas');
    expect(screen.getAllByRole('listitem').map((li) => li.querySelector('b')?.textContent)).toEqual(['Press de banca con barra', 'Dominadas']);

    fireEvent.change(screen.getAllByLabelText('Series')[0] as HTMLElement, { target: { value: '4' } });
    fireEvent.click(screen.getAllByRole('button', { name: 'Subir ejercicio' })[1] as HTMLElement);
    expect(screen.getAllByRole('listitem').map((li) => li.querySelector('b')?.textContent)).toEqual(['Dominadas', 'Press de banca con barra']);

    fireEvent.click(screen.getByRole('button', { name: 'Guardar rutina' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/rutinas'));
    expect(await screen.findByText('Empuje A')).toBeTruthy();
    expect(screen.getByText(/2 ejercicios · 7 series · unos \d+ min/u)).toBeTruthy();

    const db = openUserDb(userId);
    const [saved] = await db.routines.toArray();
    expect(saved?.items.map((i) => i.exerciseId)).toEqual([MOCK_CATALOG.exercises[3]?.id, MOCK_CATALOG.exercises[0]?.id]);
    expect(saved?.items[1]?.target?.sets).toBe(4);
    expect((await listOutbox(db)).filter((m) => m.entity === 'routine').map((m) => m.op)).toEqual(['upsert']);
  });

  it('duplica una rutina con otro nombre y sin tocar la original', async () => {
    const { mock } = await seedOwner();
    await renderApp('/rutinas/nueva', mock.fetch);
    fireEvent.change(await screen.findByLabelText('Nombre de la rutina'), { target: { value: 'Tirón' } });
    await pick('remo', 'Remo con barra');
    fireEvent.click(screen.getByRole('button', { name: 'Guardar rutina' }));
    await screen.findByText('Tirón');
    fireEvent.click(screen.getByRole('button', { name: 'Rutina: Tirón' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Duplicar' }));
    expect(await screen.findByText('Tirón (copia)')).toBeTruthy();
    expect(screen.getByText('Tirón')).toBeTruthy();
  });

  it('eliminar pide confirmación, deja deshacer y al salir de la pantalla se confirma con su lápida', async () => {
    const { mock, userId } = await seedOwner();
    await renderApp('/rutinas/nueva', withoutSync(mock.fetch));
    fireEvent.change(await screen.findByLabelText('Nombre de la rutina'), { target: { value: 'Piernas' } });
    await pick('sentadilla', 'Sentadilla con barra');
    fireEvent.click(screen.getByRole('button', { name: 'Guardar rutina' }));
    await screen.findByText('Piernas');
    const db = openUserDb(userId);

    fireEvent.click(screen.getByRole('button', { name: 'Rutina: Piernas' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Eliminar' }));
    expect(await screen.findByRole('heading', { name: '¿Eliminar la rutina?' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar', hidden: false }));
    expect(await screen.findByText('Rutina eliminada.')).toBeTruthy();
    expect(screen.queryByText('Piernas')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Deshacer' }));
    expect(await screen.findByText('Piernas')).toBeTruthy();
    expect(await db.routines.count()).toBe(1);

    // Eliminar de verdad: al salir de la pantalla la lápida queda en el outbox.
    fireEvent.click(screen.getByRole('button', { name: 'Rutina: Piernas' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Eliminar' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Eliminar', hidden: false }));
    await screen.findByText('Rutina eliminada.');
    fireEvent.click(screen.getByRole('link', { name: 'Ejercicios' }));
    await waitFor(async () => expect(await db.routines.count()).toBe(0));
    expect((await listOutbox(db)).filter((m) => m.entity === 'routine').map((m) => m.op)).toEqual(['upsert', 'delete']);
  });
});

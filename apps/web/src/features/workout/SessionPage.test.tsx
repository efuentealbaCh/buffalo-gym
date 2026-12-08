import 'fake-indexeddb/auto';
import type { RoutineData } from '@app/shared';
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { MOCK_CATALOG } from '../../api/mock/catalog-fixture.ts';
import { openCatalogDb, replaceCatalog } from '../../local-db/catalog-db.ts';
import { clearMeta } from '../../local-db/meta.ts';
import { countPending } from '../../local-db/outbox.ts';
import { openUserDb } from '../../local-db/user-db.ts';
import { defaultWriteDeps, applyWrites } from '../../local-db/writes.ts';
import { renderApp } from '../../test/render.tsx';
import { holdCatalogRead, resetCatalogDb, seedOwner, withoutSync } from '../../test/seed.ts';
import { saveSettings } from '../user-data/settings.ts';

const [BENCH, , , PULLUP] = MOCK_CATALOG.exercises;
if (!BENCH || !PULLUP) throw new Error('semilla incompleta');

const ROUTINE: RoutineData = {
  id: '00000000-0000-4000-8000-0000000000a1',
  name: 'Empuje A',
  notes: null,
  position: 0,
  items: [
    { exerciseId: BENCH.id, exerciseSource: 'catalog', target: { sets: 2, reps: 8, weight: { amount: 60, unit: 'kg' } }, restS: 90 },
    { exerciseId: PULLUP.id, exerciseSource: 'catalog', target: { sets: 1, reps: 6 }, restS: null },
  ],
};

beforeEach(async () => {
  await clearMeta();
  await resetCatalogDb();
  await replaceCatalog(openCatalogDb(), MOCK_CATALOG);
});
afterEach(cleanup);

async function withRoutine(options: { unit?: 'kg' | 'lb' } = {}) {
  const seeded = await seedOwner();
  const db = openUserDb(seeded.userId);
  await applyWrites(db, defaultWriteDeps, [{ entity: 'routine', op: 'upsert', data: ROUTINE }]);
  if (options.unit) await saveSettings(db, defaultWriteDeps, seeded.userId, { weightUnit: options.unit });
  return { ...seeded, db };
}

describe('Sesión desde una rutina (CA-18, CA-19, CA-20, CA-22, CA-23)', () => {
  it('Hoy propone la rutina, la inicia sin tabs y prellena las series con el objetivo', async () => {
    const { mock } = await withRoutine();
    const { router } = await renderApp('/', mock.fetch);
    expect(await screen.findByRole('heading', { name: 'Empuje A' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Empezar sesión' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/sesion'));
    expect(await screen.findByRole('heading', { level: 1, name: 'Empuje A' })).toBeTruthy();
    expect(screen.queryByRole('navigation', { name: 'Navegación principal' })).toBeNull();
    expect((await screen.findAllByLabelText('Peso (kg)')).map((i) => (i as HTMLInputElement).value)).toEqual(['60', '60']);
    expect((await screen.findAllByLabelText('reps')).map((i) => (i as HTMLInputElement).value)).toEqual(['8', '8', '6']);
  });

  it('Hoy no ofrece empezar mientras no lee los ejercicios: la sesión nunca nace vacía', async () => {
    const { mock, db } = await withRoutine();
    const release = await holdCatalogRead();
    try {
      await renderApp('/', mock.fetch);
      await screen.findByRole('heading', { level: 1, name: /Hola/u });
      // Margen para que la rutina (otra base, sin retener) ya se haya leído.
      await expect(screen.findByRole('button', { name: 'Empezar sesión' }, { timeout: 500 })).rejects.toThrow();
    } finally {
      await release();
    }
    fireEvent.click(await screen.findByRole('button', { name: 'Empezar sesión' }));
    expect(await screen.findAllByLabelText('Peso (kg)')).toHaveLength(2);
    expect(await db.workoutExercises.count()).toBe(2);
  });

  it('una serie prellenada se marca hecha con un toque, arranca el descanso y se puede saltar', async () => {
    const { mock, db } = await withRoutine();
    await renderApp('/', mock.fetch);
    await screen.findByRole('heading', { name: 'Empuje A' });
    fireEvent.click(await screen.findByRole('button', { name: 'Empezar sesión' }));
    const done = await screen.findAllByRole('button', { name: 'Serie hecha' });
    fireEvent.click(done[0] as HTMLElement);
    expect(await screen.findByRole('button', { name: 'Hecha' })).toBeTruthy();
    const rest = await screen.findByRole('region', { name: 'Descanso' });
    expect(within(rest).getByRole('timer').textContent).toMatch(/^1:(\d\d)$|^0:\d\d$/u);
    fireEvent.click(within(rest).getByRole('button', { name: 'Saltar descanso' }));
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Descanso' })).toBeNull());
    const sets = await db.workoutSets.toArray();
    expect(sets.filter((s) => s.doneAt !== null)).toHaveLength(1);
    expect(sets.find((s) => s.doneAt)?.weight).toEqual({ amount: 60, unit: 'kg' });
  });

  it('un peso no numérico o negativo muestra el error bajo el campo y no se guarda (CA-20, CA-66)', async () => {
    const { mock, db } = await withRoutine();
    await renderApp('/', mock.fetch);
    await screen.findByRole('heading', { name: 'Empuje A' });
    fireEvent.click(await screen.findByRole('button', { name: 'Empezar sesión' }));
    const weight = (await screen.findAllByLabelText('Peso (kg)'))[0] as HTMLInputElement;
    for (const bad of ['abc', '-5', '1001', '62,555']) {
      fireEvent.change(weight, { target: { value: bad } });
      fireEvent.blur(weight);
      expect(await screen.findByText('Escribe un peso mayor que 0. No se guardó.')).toBeTruthy();
      expect(weight.getAttribute('aria-invalid')).toBe('true');
    }
    expect((await db.workoutSets.toArray()).every((s) => s.weight === null || s.weight.amount === 60)).toBe(true);
    fireEvent.change(weight, { target: { value: '62,5' } });
    fireEvent.blur(weight);
    await waitFor(async () => expect((await db.workoutSets.toArray()).some((s) => s.weight?.amount === 62.5)).toBe(true));
    expect(screen.queryByText('Escribe un peso mayor que 0. No se guardó.')).toBeNull();
  });

  it('los botones ± cambian el peso con el paso elegido (kg: 1,25, 2,5 y 5)', async () => {
    const { mock, db } = await withRoutine();
    await renderApp('/', mock.fetch);
    await screen.findByRole('heading', { name: 'Empuje A' });
    fireEvent.click(await screen.findByRole('button', { name: 'Empezar sesión' }));
    const group = await screen.findByRole('group', { name: 'Paso:' });
    expect(within(group).getAllByRole('button').map((b) => b.textContent)).toEqual(['1,25 kg', '2,5 kg', '5 kg']);
    fireEvent.click(within(group).getByRole('button', { name: '5 kg' }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Subir: Peso (kg)' })[0] as HTMLElement);
    await waitFor(async () => expect((await db.workoutSets.toArray()).some((s) => s.weight?.amount === 65)).toBe(true));
  });

  it('en lb muestra el peso guardado en kg convertido y, al marcarla hecha sin editar, guarda el mismo kg (CA-61, CA-64)', async () => {
    const { mock, db } = await withRoutine({ unit: 'lb' });
    await renderApp('/', mock.fetch);
    await screen.findByRole('heading', { name: 'Empuje A' });
    fireEvent.click(await screen.findByRole('button', { name: 'Empezar sesión' }));
    const weight = (await screen.findAllByLabelText('Peso (lb)'))[0] as HTMLInputElement;
    expect(weight.value).toBe('132,3');
    fireEvent.focus(weight);
    fireEvent.blur(weight);
    fireEvent.click((await screen.findAllByRole('button', { name: 'Serie hecha' }))[0] as HTMLElement);
    await waitFor(async () => expect((await db.workoutSets.toArray()).some((s) => s.doneAt !== null)).toBe(true));
    const done = (await db.workoutSets.toArray()).find((s) => s.doneAt !== null);
    expect(done?.weight).toEqual({ amount: 60, unit: 'kg' });
  });

  it('las notas de la sesión conservan lo escrito mientras se guarda y quedan guardadas al salir del campo (M3)', async () => {
    const { mock, db } = await withRoutine();
    await renderApp('/', withoutSync(mock.fetch));
    await screen.findByRole('heading', { name: 'Empuje A' });
    fireEvent.click(await screen.findByRole('button', { name: 'Empezar sesión' }));
    fireEvent.click((await screen.findAllByRole('button', { name: 'Serie hecha' }))[0] as HTMLElement);
    await screen.findByRole('button', { name: 'Hecha' });
    fireEvent.click(screen.getByRole('button', { name: 'Terminar' }));
    const notes = (await screen.findByLabelText('Notas de la sesión')) as HTMLTextAreaElement;
    fireEvent.change(notes, { target: { value: 'Buen' } });
    // Sin esperar a IndexedDB: lo tecleado no puede volver al valor anterior.
    expect(notes.value).toBe('Buen');
    fireEvent.change(notes, { target: { value: 'Buen día' } });
    expect(notes.value).toBe('Buen día');
    fireEvent.blur(notes);
    await waitFor(async () => expect((await db.workouts.toArray())[0]?.notes).toBe('Buen día'));
  });

  it('guardar la sesión incluye las notas aunque el campo no haya perdido el foco (M3)', async () => {
    const { mock, db } = await withRoutine();
    await renderApp('/', withoutSync(mock.fetch));
    await screen.findByRole('heading', { name: 'Empuje A' });
    fireEvent.click(await screen.findByRole('button', { name: 'Empezar sesión' }));
    fireEvent.click((await screen.findAllByRole('button', { name: 'Serie hecha' }))[0] as HTMLElement);
    await screen.findByRole('button', { name: 'Hecha' });
    fireEvent.click(screen.getByRole('button', { name: 'Terminar' }));
    fireEvent.change(await screen.findByLabelText('Notas de la sesión'), { target: { value: 'Rodilla bien' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar sesión' }));
    await screen.findByRole('heading', { level: 1, name: /Hola/u });
    expect((await db.workouts.toArray())[0]).toMatchObject({ status: 'finished', notes: 'Rodilla bien' });
  });

  it('terminar muestra el resumen; guardar pasa la sesión al historial y vuelve a Hoy', async () => {
    const { mock, db } = await withRoutine();
    await renderApp('/', withoutSync(mock.fetch));
    await screen.findByRole('heading', { name: 'Empuje A' });
    fireEvent.click(await screen.findByRole('button', { name: 'Empezar sesión' }));
    fireEvent.click((await screen.findAllByRole('button', { name: 'Serie hecha' }))[0] as HTMLElement);
    await screen.findByRole('button', { name: 'Hecha' });
    fireEvent.click(screen.getByRole('button', { name: 'Terminar' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Resumen de la sesión' })).toBeTruthy();
    expect(screen.getByText('480 kg movidos')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Guardar sesión' }));
    expect(await screen.findByRole('heading', { level: 1, name: /Hola/u })).toBeTruthy();
    const [workout] = await db.workouts.toArray();
    expect(workout).toMatchObject({ status: 'finished', routineName: 'Empuje A' });
    expect(workout?.endedAt).not.toBeNull();
    expect(await countPending(db)).toBeGreaterThan(0);
  });

  it('sin series hechas el resumen es vacío y permite volver o descartar', async () => {
    const { mock } = await withRoutine();
    await renderApp('/', mock.fetch);
    await screen.findByRole('heading', { name: 'Empuje A' });
    fireEvent.click(await screen.findByRole('button', { name: 'Empezar sesión' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Terminar' }));
    expect(await screen.findByRole('heading', { name: 'No registraste series' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Volver a la sesión' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Empuje A' })).toBeTruthy();
  });

  it('descartar pide confirmación y no borra nada si se sigue entrenando', async () => {
    const { mock, db } = await withRoutine();
    await renderApp('/', mock.fetch);
    await screen.findByRole('heading', { name: 'Empuje A' });
    fireEvent.click(await screen.findByRole('button', { name: 'Empezar sesión' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Descartar sesión' }));
    expect(await screen.findByRole('heading', { name: '¿Descartar la sesión?' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Seguir entrenando' }));
    expect(await db.workouts.count()).toBe(1);
    fireEvent.click(screen.getByRole('button', { name: 'Descartar sesión' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Descartar' }));
    await waitFor(async () => expect(await db.workouts.count()).toBe(0));
    expect(await db.workoutSets.count()).toBe(0);
  });

  it('al cerrar y volver a abrir la app, Hoy ofrece continuar la sesión con todo lo registrado (CA-22)', async () => {
    const { mock } = await withRoutine();
    const first = await renderApp('/', mock.fetch);
    await screen.findByRole('heading', { name: 'Empuje A' });
    fireEvent.click(await screen.findByRole('button', { name: 'Empezar sesión' }));
    fireEvent.click((await screen.findAllByRole('button', { name: 'Serie hecha' }))[0] as HTMLElement);
    await screen.findByRole('button', { name: 'Hecha' });
    first.unmount();
    cleanup();
    await renderApp('/', mock.fetch);
    expect(await screen.findByText('Sesión en curso: Empuje A')).toBeTruthy();
    fireEvent.click(screen.getByRole('link', { name: 'Continuar' }));
    expect(await screen.findByRole('button', { name: 'Hecha' })).toBeTruthy();
  });
});

describe('Entreno libre y ejercicios de la sesión (CA-21)', () => {
  it('empieza vacío, agrega ejercicios con el selector y los quita sin tocar la rutina', async () => {
    const { mock, db } = await withRoutine();
    await renderApp('/', mock.fetch);
    fireEvent.click(await screen.findByRole('button', { name: 'Entreno libre' }));
    expect(await screen.findByRole('heading', { name: 'Entreno libre: aún sin ejercicios' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Agregar ejercicio' }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByRole('searchbox'), { target: { value: 'plancha' } });
    fireEvent.click(await within(dialog).findByRole('button', { name: /Plancha/u }));
    expect(await screen.findByRole('heading', { level: 2, name: 'Plancha' })).toBeTruthy();
    expect(screen.getByLabelText('Tiempo (s)')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Opciones' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Quitar ejercicio' }));
    await waitFor(() => expect(screen.queryByRole('heading', { level: 2, name: 'Plancha' })).toBeNull());
    expect((await db.routines.toArray())[0]).toEqual(ROUTINE);
  });
});

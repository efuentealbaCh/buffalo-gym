/** Criterios de aceptación del MVP que cruzan varias pantallas (paso 17a). */
import 'fake-indexeddb/auto';
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { MOCK_CATALOG } from '../api/mock/catalog-fixture.ts';
import { openCatalogDb, replaceCatalog } from '../local-db/catalog-db.ts';
import { clearMeta } from '../local-db/meta.ts';
import { openUserDb } from '../local-db/user-db.ts';
import { defaultWriteDeps } from '../local-db/writes.ts';
import { renderApp, renderInRouter } from '../test/render.tsx';
import { resetCatalogDb, seedOwner, withoutSync } from '../test/seed.ts';
import { LegalPage } from './legal/LegalPage.tsx';
import { saveSettings } from './user-data/settings.ts';

beforeEach(async () => {
  await clearMeta();
  await resetCatalogDb();
  await replaceCatalog(openCatalogDb(), MOCK_CATALOG);
});
afterEach(cleanup);

describe('CA-62: 135 lb se escribe, se guarda y se vuelve a ver sin deriva', () => {
  it('en lb se ve 135 y al cambiar a kg 61,23; dos decimales en lb se rechazan', async () => {
    const { mock, userId } = await seedOwner();
    const db = openUserDb(userId);
    await saveSettings(db, defaultWriteDeps, userId, { weightUnit: 'lb' });
    await renderApp('/', withoutSync(mock.fetch));
    fireEvent.click(await screen.findByRole('button', { name: 'Entreno libre' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Agregar ejercicio' }));
    fireEvent.change(await screen.findByRole('searchbox'), { target: { value: 'press de banca' } });
    fireEvent.click(await screen.findByRole('button', { name: /Press de banca con barra/u }));
    const weight = (await screen.findByLabelText('Peso (lb)')) as HTMLInputElement;

    fireEvent.change(weight, { target: { value: '135,25' } });
    fireEvent.blur(weight);
    expect(await screen.findByText('Escribe un peso mayor que 0. No se guardó.')).toBeTruthy();

    fireEvent.change(weight, { target: { value: '135' } });
    fireEvent.blur(weight);
    await waitFor(async () => expect((await db.workoutSets.toArray())[0]?.weight).toEqual({ amount: 135, unit: 'lb' }));

    cleanup();
    await renderApp('/sesion', withoutSync(mock.fetch));
    expect(((await screen.findByLabelText('Peso (lb)')) as HTMLInputElement).value).toBe('135');

    await saveSettings(db, defaultWriteDeps, userId, { weightUnit: 'kg' });
    await waitFor(() => expect((screen.getByLabelText('Peso (kg)') as HTMLInputElement).value).toBe('61,23'));
    expect((await db.workoutSets.toArray())[0]?.weight).toEqual({ amount: 135, unit: 'lb' });
  });
});

describe('CA-50: el aviso de privacidad se alcanza desde la cuenta', () => {
  it('Cuenta enlaza al aviso', async () => {
    const { mock } = await seedOwner();
    await renderApp('/cuenta', mock.fetch);
    expect((await screen.findByRole('link', { name: /privacidad/iu })).getAttribute('href')).toBe('/legal/privacidad');
  });

  it('el aviso dice qué se guarda, quién lo ve y que el dueño tiene acceso técnico', async () => {
    await renderInRouter(<LegalPage document="privacy" />);
    const text = document.body.textContent ?? '';
    expect(text).toMatch(/acceso técnico/iu);
    expect(text).toMatch(/entrenamiento/iu);
    expect(text).toMatch(/finalidad|para qué/iu);
  });
});

describe('CA-33: una sesión del historial se puede corregir', () => {
  const id = '00000000-0000-4000-8000-000000000001';
  const exerciseId = '00000000-0000-4000-8000-000000000002';
  const setId = '00000000-0000-4000-8000-000000000003';
  const endedAt = '2026-12-06T16:00:00.000Z';

  async function openSession() {
    const { mock, userId } = await seedOwner();
    const db = openUserDb(userId);
    await db.workouts.put({ id, routineId: null, routineName: 'Pecho', startedAt: '2026-12-06T15:00:00.000Z', endedAt, status: 'finished', notes: null });
    await db.workoutExercises.put({ id: exerciseId, workoutId: id, position: 0, exerciseId: MOCK_CATALOG.exercises[0]!.id, exerciseSource: 'catalog', exerciseName: 'Press', trackingType: 'weight_reps', restS: null, target: null });
    await db.workoutSets.put({ id: setId, workoutExerciseId: exerciseId, position: 0, isWarmup: false, weight: { amount: 50, unit: 'kg' }, reps: 8, durationS: null, distanceM: null, doneAt: endedAt });
    await renderApp(`/progreso/sesion/${id}`, withoutSync(mock.fetch));
    fireEvent.click(await screen.findByRole('button', { name: 'Corregir sesión' }));
    return db;
  }
  const type = (label: string, value: string, index = 0) => {
    const input = screen.getAllByLabelText(label)[index]!;
    fireEvent.change(input, { target: { value } });
    fireEvent.blur(input);
  };

  it('sin red, corrige peso y repeticiones, quedan en el outbox y la sesión sigue terminada', async () => {
    const db = await openSession();
    type('Peso (kg)', '55');
    await waitFor(async () => expect((await db.workoutSets.get(setId))?.weight).toEqual({ amount: 55, unit: 'kg' }));
    type('reps', '10');
    await waitFor(async () => expect((await db.workoutSets.get(setId))?.reps).toBe(10));
    expect((await db.workoutSets.get(setId))?.doneAt).toBe(endedAt);
    expect((await db.outbox.toArray()).map((m) => m.entity)).toEqual(['workoutSet', 'workoutSet']);
    expect((await db.workouts.get(id))?.status).toBe('finished');
    fireEvent.click(screen.getByRole('button', { name: 'Listo' }));
    expect(await screen.findByText(/55 kg/u)).toBeTruthy();
  });

  it('agrega una serie hecha con la hora de la sesión (no la de hoy) y la quita', async () => {
    const db = await openSession();
    fireEvent.click(screen.getByRole('button', { name: 'Agregar serie' }));
    await waitFor(async () => expect(await db.workoutSets.count()).toBe(2));
    expect((await db.workoutSets.toArray()).map((s) => s.doneAt)).toEqual([endedAt, endedAt]);
    fireEvent.click(await screen.findByRole('button', { name: 'Quitar serie 2: Press' }));
    await waitFor(async () => expect(await db.workoutSets.count()).toBe(1));
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Agregar serie' }));
  });

  it('puede desmarcar una serie como hecha y marcarla como calentamiento', async () => {
    const db = await openSession();
    fireEvent.click(screen.getByLabelText('Marcar calentamiento'));
    await waitFor(async () => expect((await db.workoutSets.get(setId))?.isWarmup).toBe(true));
    fireEvent.click(screen.getByLabelText('Serie hecha'));
    await waitFor(async () => expect((await db.workoutSets.get(setId))?.doneAt).toBeNull());
  });
});

describe('CA-11: sección de créditos', () => {
  it('se llega desde Cuenta e indica que los nombres son propios, con la licencia de cada fuente', async () => {
    const { mock } = await seedOwner();
    await renderApp('/cuenta', mock.fetch);
    fireEvent.click(await screen.findByRole('link', { name: /créditos/iu }));
    expect(await screen.findByRole('heading', { name: 'Créditos' })).toBeTruthy();
    expect(screen.getByText(/lista propia de Buffalo Gym/u)).toBeTruthy();
    expect(await screen.findByText(MOCK_CATALOG.sources[0]!.attributionText)).toBeTruthy();
    expect(screen.getByText(new RegExp(MOCK_CATALOG.sources[0]!.licenseName, 'u'))).toBeTruthy();
  });
});

describe('dispositivo sin catálogo descargado', () => {
  const routine = {
    id: '00000000-0000-4000-8000-000000000010',
    name: 'Pecho',
    notes: null,
    position: 0,
    items: [{ exerciseId: MOCK_CATALOG.exercises[0]!.id, exerciseSource: 'catalog' as const, restS: 90, target: null }],
  };

  it.each(['/', '/rutinas'])('en %s no crea una sesión vacía y avisa que el catálogo aún se descarga', async (path) => {
    await resetCatalogDb();
    const { mock, userId } = await seedOwner();
    const db = openUserDb(userId);
    await db.routines.put(routine);
    const offline: typeof fetch = async (input, init) => {
      if (String(input instanceof Request ? input.url : input).includes('/catalog')) throw new TypeError('sin red');
      return withoutSync(mock.fetch)(input, init);
    };
    const { router } = await renderApp(path, offline);
    fireEvent.click(await screen.findByRole('button', { name: 'Empezar sesión' }));
    expect(await screen.findByText(/catálogo de ejercicios aún se está descargando/u)).toBeTruthy();
    expect(await db.workouts.count()).toBe(0);
    expect(await db.outbox.count()).toBe(0);
    expect(router.state.location.pathname).toBe(path);
  });
});

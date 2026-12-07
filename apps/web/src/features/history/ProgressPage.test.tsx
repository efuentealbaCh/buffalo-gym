import 'fake-indexeddb/auto';
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { clearMeta } from '../../local-db/meta.ts';
import { listOutbox } from '../../local-db/outbox.ts';
import { openUserDb } from '../../local-db/user-db.ts';
import { renderApp } from '../../test/render.tsx';
import { resetCatalogDb, seedOwner } from '../../test/seed.ts';

const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const PRESS = uid(500);

beforeEach(async () => {
  await clearMeta();
  await resetCatalogDb();
});
afterEach(() => {
  cleanup();
  Object.defineProperty(navigator, 'onLine', { value: true, configurable: true });
});

async function seedHistory(userId: string, unit: 'kg' | 'lb' = 'kg') {
  const db = openUserDb(userId);
  await db.userSettings.put({ userId, weightUnit: unit, theme: 'dark', equipment: [], myGymEnabled: false });
  await db.workouts.put({ id: uid(1), routineId: null, routineName: 'Pecho', startedAt: '2026-12-06T15:00:00.000Z', endedAt: '2026-12-06T16:00:00.000Z', status: 'finished', notes: 'Buen día' });
  await db.workoutExercises.put({ id: uid(11), workoutId: uid(1), position: 0, exerciseId: PRESS, exerciseSource: 'catalog', exerciseName: 'Press banca', trackingType: 'weight_reps', restS: null, target: null });
  await db.workoutSets.bulkPut([
    { id: uid(111), workoutExerciseId: uid(11), position: 0, isWarmup: true, weight: { amount: 60, unit: 'kg' }, reps: 8, durationS: null, distanceM: null, doneAt: '2026-12-06T15:10:00.000Z' },
    { id: uid(112), workoutExerciseId: uid(11), position: 1, isWarmup: false, weight: { amount: 100, unit: 'kg' }, reps: 5, durationS: null, distanceM: null, doneAt: '2026-12-06T15:20:00.000Z' },
    { id: uid(113), workoutExerciseId: uid(11), position: 2, isWarmup: false, weight: { amount: 100, unit: 'kg' }, reps: 4, durationS: null, distanceM: null, doneAt: null },
  ]);
  return db;
}

describe('Progreso: historial y récords desde el teléfono (HU-11, CA-34)', () => {
  it('sin sesiones terminadas invita a entrenar', async () => {
    const { mock } = await seedOwner();
    await renderApp('/progreso', mock.fetch);
    expect(await screen.findByText('Aún no hay sesiones')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Ir a entrenar' }).getAttribute('href')).toBe('/');
  });

  it('lista las sesiones y los récords por ejercicio, en la unidad del usuario', async () => {
    const { mock, userId } = await seedOwner();
    await seedHistory(userId, 'lb');
    await renderApp('/progreso', mock.fetch);
    const history = await screen.findByRole('list', { name: 'Sesiones terminadas' });
    const item = within(history).getByRole('link', { name: /Pecho/ });
    expect(item.textContent).toContain('Domingo 06-12-2026');
    expect(item.textContent).toContain('60 min');
    expect(item.getAttribute('href')).toBe(`/progreso/sesion/${uid(1)}`);
    const records = screen.getByRole('list', { name: 'Récords por ejercicio' });
    expect(within(records).getByText('Press banca')).toBeTruthy();
    expect(within(records).getByText('220,5 lb × 5')).toBeTruthy();
  });

  it('el detalle muestra cada serie (con calentamiento y sin hacer marcados) y las notas', async () => {
    const { mock, userId } = await seedOwner();
    await seedHistory(userId);
    await renderApp(`/progreso/sesion/${uid(1)}`, mock.fetch);
    expect(await screen.findByRole('heading', { level: 1, name: 'Pecho' })).toBeTruthy();
    expect(screen.getByText('Press banca')).toBeTruthy();
    expect(screen.getByText(/60 kg × 8/)).toBeTruthy();
    expect(screen.getByText('Calentamiento')).toBeTruthy();
    expect(screen.getByText('Sin hacer')).toBeTruthy();
    expect(screen.getByText('Buen día')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Volver' }).getAttribute('href')).toBe('/progreso');
  });

  it('una sesión que no existe dice «no encontramos» y vuelve a Progreso', async () => {
    const { mock } = await seedOwner();
    await renderApp(`/progreso/sesion/${uid(99)}`, mock.fetch);
    expect(await screen.findByText('No encontramos esta sesión')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Ir a Progreso' }).getAttribute('href')).toBe('/progreso');
  });

  it('eliminar pide confirmación, borra con lápidas y vuelve al historial', async () => {
    const { mock, userId } = await seedOwner();
    const db = await seedHistory(userId);
    Object.defineProperty(navigator, 'onLine', { value: false, configurable: true });
    await renderApp(`/progreso/sesion/${uid(1)}`, mock.fetch);
    fireEvent.click(await screen.findByRole('button', { name: 'Eliminar sesión' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/No se puede deshacer/)).toBeTruthy();
    expect(await db.workouts.count()).toBe(1);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Eliminar sesión' }));
    await waitFor(async () => expect(await db.workouts.count()).toBe(0));
    expect((await listOutbox(db)).map((m) => `${m.entity}:${m.op}`)).toEqual(expect.arrayContaining(['workout:delete', 'workoutExercise:delete', 'workoutSet:delete']));
    expect(await screen.findByText('Aún no hay sesiones')).toBeTruthy();
  });

  it('funciona sin conexión: todo sale de IndexedDB', async () => {
    const { mock, userId } = await seedOwner();
    await seedHistory(userId);
    await renderApp('/', mock.fetch);
    await screen.findByRole('heading', { level: 1, name: 'Hola, Dueña' });
    cleanup();
    Object.defineProperty(navigator, 'onLine', { value: false, configurable: true });
    await renderApp('/progreso', mock.fetch);
    expect(await screen.findByRole('list', { name: 'Sesiones terminadas' })).toBeTruthy();
  });
});

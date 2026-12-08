import 'fake-indexeddb/auto';
import type { RoutineData } from '@app/shared';
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { MOCK_CATALOG } from '../../api/mock/catalog-fixture.ts';
import { openCatalogDb, replaceCatalog } from '../../local-db/catalog-db.ts';
import { clearMeta } from '../../local-db/meta.ts';
import { openUserDb } from '../../local-db/user-db.ts';
import { applyWrites, defaultWriteDeps } from '../../local-db/writes.ts';
import { renderApp } from '../../test/render.tsx';
import { resetCatalogDb, seedOwner } from '../../test/seed.ts';
import { removeSet, setDone, updateSet } from './workout.ts';

const BENCH = MOCK_CATALOG.exercises[0]!;
const ROUTINE: RoutineData = {
  id: '00000000-0000-4000-8000-0000000000b1',
  name: 'Empuje B',
  notes: null,
  position: 0,
  items: [{ exerciseId: BENCH.id, exerciseSource: 'catalog', target: { sets: 1, reps: 10, weight: { amount: 60, unit: 'kg' } }, restS: null }],
};

beforeEach(async () => {
  await clearMeta();
  await resetCatalogDb();
  await replaceCatalog(openCatalogDb(), MOCK_CATALOG);
});
afterEach(cleanup);

async function openSession() {
  const seeded = await seedOwner();
  const db = openUserDb(seeded.userId);
  await applyWrites(db, defaultWriteDeps, [{ entity: 'routine', op: 'upsert', data: ROUTINE }]);
  await renderApp('/', seeded.mock.fetch);
  await screen.findByRole('heading', { name: 'Empuje B' });
  fireEvent.click(await screen.findByRole('button', { name: 'Empezar sesión' }));
  const reps = (await screen.findByLabelText('reps')) as HTMLInputElement;
  return { db, reps };
}

const onlySet = async (db: ReturnType<typeof openUserDb>) => (await db.workoutSets.toArray())[0]!;

describe('editar una serie y marcarla hecha (CA-19, CA-20)', () => {
  it('control: si el cambio ya se guardó antes de tocar «Serie hecha», se conserva', async () => {
    const { db, reps } = await openSession();
    fireEvent.change(reps, { target: { value: '8' } });
    fireEvent.blur(reps);
    await waitFor(async () => expect((await onlySet(db)).reps).toBe(8));
    await waitFor(() => expect(reps.value).toBe('8'));
    fireEvent.click(screen.getByRole('button', { name: 'Serie hecha' }));
    await waitFor(async () => expect((await onlySet(db)).doneAt).not.toBeNull());
    expect((await onlySet(db)).reps).toBe(8);
  });

  it('tocar «Serie hecha» justo después de escribir no pierde las repeticiones', async () => {
    const { db, reps } = await openSession();
    // El mismo orden que un toque real: el campo pierde el foco y el botón recibe el clic antes del siguiente render.
    fireEvent.change(reps, { target: { value: '8' } });
    fireEvent.blur(reps);
    fireEvent.click(screen.getByRole('button', { name: 'Serie hecha' }));
    await waitFor(async () => expect((await onlySet(db)).doneAt).not.toBeNull());
    expect((await onlySet(db)).reps).toBe(8);
  });

  it('«+» justo después de escribir suma sobre lo escrito, no sobre el valor anterior', async () => {
    const { db, reps } = await openSession();
    fireEvent.change(reps, { target: { value: '8' } });
    fireEvent.blur(reps);
    fireEvent.click(screen.getByRole('button', { name: 'Subir: reps' }));
    await waitFor(async () => expect((await onlySet(db)).reps).toBe(9));
    await waitFor(() => expect(reps.value).toBe('9'));
  });

  it('dos toques seguidos en «+» suman dos pasos de peso', async () => {
    const { db } = await openSession();
    const plus = screen.getByRole('button', { name: 'Subir: Peso (kg)' });
    fireEvent.click(plus);
    fireEvent.click(plus);
    await waitFor(async () => expect((await onlySet(db)).weight?.amount).toBe(65));
  });

  it('«Agregar serie» justo después de escribir copia las repeticiones nuevas', async () => {
    const { db, reps } = await openSession();
    fireEvent.change(reps, { target: { value: '8' } });
    fireEvent.blur(reps);
    fireEvent.click(screen.getByRole('button', { name: 'Agregar serie' }));
    await waitFor(async () => expect(await db.workoutSets.count()).toBe(2));
    expect((await db.workoutSets.toArray()).map((s) => s.reps)).toEqual([8, 8]);
  });

  it('guardar la sesión justo después de escribir la nota conserva la nota', async () => {
    const { db } = await openSession();
    fireEvent.click(screen.getByRole('button', { name: 'Serie hecha' }));
    await screen.findByRole('button', { name: 'Hecha' });
    fireEvent.click(screen.getByRole('button', { name: 'Terminar' }));
    fireEvent.change(await screen.findByLabelText('Notas de la sesión'), { target: { value: 'bien' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar sesión' }));
    await waitFor(async () => expect((await db.workouts.toArray())[0]!.status).toBe('finished'));
    expect((await db.workouts.toArray())[0]!.notes).toBe('bien');
  });
});

// Dos escrituras con la misma copia de la fila, como las lanza una pantalla que aún no se volvió a pintar.
describe('escrituras seguidas sobre una copia vieja (también la corrección del historial)', () => {
  async function seedSets() {
    const db = openUserDb((await seedOwner()).userId);
    const workoutExerciseId = '00000000-0000-4000-8000-0000000000c2';
    const base = { workoutExerciseId, isWarmup: false, weight: null, reps: 10, durationS: null, distanceM: null, doneAt: null };
    const first = { ...base, id: '00000000-0000-4000-8000-0000000000d1', position: 0 };
    const second = { ...base, id: '00000000-0000-4000-8000-0000000000d2', position: 1 };
    await applyWrites(db, defaultWriteDeps, [first, second].map((data) => ({ entity: 'workoutSet' as const, op: 'upsert' as const, data })));
    return { db, first, second };
  }

  it('dos cambios de campos distintos se conservan, también en el outbox', async () => {
    const { db, first } = await seedSets();
    await Promise.all([updateSet(db, defaultWriteDeps, first, { reps: 8 }), updateSet(db, defaultWriteDeps, first, { isWarmup: true })]);
    expect(await db.workoutSets.get(first.id)).toMatchObject({ reps: 8, isWarmup: true });
    const sent = (await db.outbox.toArray()).filter((m) => m.id === first.id);
    expect(sent.some((m) => m.data?.reps === 8 && m.data.isWarmup === true)).toBe(true);
  });

  it('quitar una serie no pisa el cambio recién hecho en otra', async () => {
    const { db, first, second } = await seedSets();
    await Promise.all([updateSet(db, defaultWriteDeps, second, { reps: 8 }), removeSet(db, defaultWriteDeps, first)]);
    expect(await db.workoutSets.toArray()).toEqual([expect.objectContaining({ id: second.id, position: 0, reps: 8 })]);
  });

  it('un cambio tardío no revive una serie ya quitada', async () => {
    const { db, first } = await seedSets();
    await removeSet(db, defaultWriteDeps, first);
    await updateSet(db, defaultWriteDeps, first, { reps: 8 });
    await setDone(db, defaultWriteDeps, first, true);
    expect(await db.workoutSets.get(first.id)).toBeUndefined();
  });
});

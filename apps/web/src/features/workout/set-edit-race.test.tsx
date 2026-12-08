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

  // BUG: `setDone` reescribe la serie entera con el `set` del render anterior (workout.ts `setDone`,
  // SessionPage.tsx `toggleDone`) y pisa lo que el `onBlur` acaba de guardar. Quitar `.fails` al arreglarlo.
  it.fails('tocar «Serie hecha» justo después de escribir no pierde las repeticiones', async () => {
    const { db, reps } = await openSession();
    // El mismo orden que un toque real: el campo pierde el foco y el botón recibe el clic antes del siguiente render.
    fireEvent.change(reps, { target: { value: '8' } });
    fireEvent.blur(reps);
    fireEvent.click(screen.getByRole('button', { name: 'Serie hecha' }));
    await waitFor(async () => expect((await onlySet(db)).doneAt).not.toBeNull());
    expect((await onlySet(db)).reps).toBe(8);
  });
});

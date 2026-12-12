import 'fake-indexeddb/auto';
import type { CustomExerciseData } from '@app/shared';
import { cleanup, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { MOCK_CATALOG } from '../../api/mock/catalog-fixture.ts';
import { openCatalogDb, replaceCatalog } from '../../local-db/catalog-db.ts';
import { clearMeta } from '../../local-db/meta.ts';
import { openUserDb } from '../../local-db/user-db.ts';
import { applyWrites, defaultWriteDeps } from '../../local-db/writes.ts';
import { renderApp } from '../../test/render.tsx';
import { resetCatalogDb, seedOwner, withoutSync } from '../../test/seed.ts';

const byEn = (nameEn: string) => {
  const found = MOCK_CATALOG.exercises.find((e) => e.nameEn === nameEn);
  if (!found) throw new Error(nameEn);
  return found;
};
const BENCH = byEn('Barbell Bench Press');
const INCLINE = byEn('Incline Dumbbell Press');
const TREADMILL = byEn('Treadmill Run');
const CUSTOM: CustomExerciseData = {
  id: '00000000-0000-4000-8000-0000000000c1',
  name: 'Mi press',
  bodyPart: 'chest',
  primaryMuscle: 'pectorals',
  secondaryMuscles: ['triceps'],
  equipment: ['dumbbell'],
  trackingType: 'weight_reps',
};

beforeEach(async () => {
  await clearMeta();
  await resetCatalogDb();
  await replaceCatalog(openCatalogDb(), MOCK_CATALOG);
});
afterEach(cleanup);

async function openFicha(id: string, prepare?: (userId: string) => Promise<void>) {
  const { mock, userId } = await seedOwner();
  await prepare?.(userId);
  await renderApp(`/ejercicios/${id}`, withoutSync(mock.fetch));
}

describe('Ficha del ejercicio con mapa muscular (HU-22 a HU-24, HU-27, HU-29)', () => {
  it('reemplaza la ilustración genérica por el mapa y muestra la lista con un solo nombre accesible', async () => {
    await openFicha(BENCH.id);
    expect(await screen.findByRole('heading', { level: 2, name: 'Músculos que trabaja' })).toBeTruthy();
    expect(document.querySelector('.art-large')).toBeNull();
    expect(document.querySelectorAll('svg.mm')).toHaveLength(2);
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe('Press de banca con barra. Principal: Pectoral; Secundarios: Tríceps y Deltoides anterior.');
    expect(document.querySelector('svg.mm-f g[data-region="pectoral-upper"]')?.getAttribute('data-state')).toBe('primary');
    expect(document.querySelector('svg.mm-p g[data-region="triceps"]')?.getAttribute('data-state')).toBe('secondary');
  });

  it('muestra los cuatro bloques de consejos y el aviso fijo cuando existen', async () => {
    await openFicha(BENCH.id);
    const tips = (await screen.findByRole('heading', { level: 2, name: 'Consejos de técnica' })).closest('section') as HTMLElement;
    expect(within(tips).getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(['Posición inicial', 'Ejecución', 'Errores comunes', 'Respiración']);
    expect(within(tips).getByText('Inhala al bajar la barra y exhala al empujarla.')).toBeTruthy();
    expect(within(tips).getByText('Consejos orientativos. No reemplazan la guía de un profesional.')).toBeTruthy();
  });

  it('sin consejos muestra el mensaje y conserva la nota y los alias (CA-101)', async () => {
    await openFicha(INCLINE.id);
    expect(await screen.findByText('Aún no hay consejos de técnica para este ejercicio.')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Consejos de técnica' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Posición inicial' })).toBeNull();
    expect(screen.getByRole('heading', { name: 'Nota' })).toBeTruthy();
    expect(screen.getByLabelText('Nuevo alias')).toBeTruthy();
  });

  it('con principal no dibujable no resalta nada y explica el motivo (CA-89)', async () => {
    await openFicha(TREADMILL.id);
    expect(await screen.findByText('Sin zona que marcar')).toBeTruthy();
    expect(document.querySelectorAll('svg.mm')).toHaveLength(0);
    expect(document.querySelectorAll('[data-state]')).toHaveLength(0);
  });

  it('un ejercicio propio muestra el mapa y la lista, sin consejos ni mensaje de vacío (CA-108)', async () => {
    await openFicha(CUSTOM.id, async (userId) => {
      await applyWrites(openUserDb(userId), defaultWriteDeps, [{ entity: 'customExercise', op: 'upsert', data: CUSTOM }]);
    });
    expect(await screen.findByRole('img', { name: 'Mi press. Principal: Pectoral; Secundario: Tríceps.' })).toBeTruthy();
    expect(screen.queryByText(/consejos de técnica/iu)).toBeNull();
    expect(screen.getByRole('heading', { name: 'Nota' })).toBeTruthy();
  });

  it('en la lista del catálogo se mantiene la ilustración genérica', async () => {
    const { mock } = await seedOwner();
    await renderApp('/ejercicios', withoutSync(mock.fetch));
    await screen.findByText(`${MOCK_CATALOG.exercises.length} ejercicios`);
    expect(document.querySelectorAll('.ex-list img.art-thumb').length).toBe(MOCK_CATALOG.exercises.length);
    expect(document.querySelectorAll('svg.mm')).toHaveLength(0);
  });
});

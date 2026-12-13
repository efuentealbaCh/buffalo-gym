import 'fake-indexeddb/auto';
import type { RoutineData } from '@app/shared';
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MOCK_CATALOG } from '../../api/mock/catalog-fixture.ts';
import { openCatalogDb, replaceCatalog } from '../../local-db/catalog-db.ts';
import { clearMeta } from '../../local-db/meta.ts';
import { openUserDb } from '../../local-db/user-db.ts';
import { applyWrites, defaultWriteDeps } from '../../local-db/writes.ts';
import { renderApp } from '../../test/render.tsx';
import { resetCatalogDb, seedOwner, withoutSync } from '../../test/seed.ts';
import { setManifestSource } from './manifest.ts';
import { setupMedia, stubMatchMedia, stubOnline } from './player-test-utils.tsx';
import { makeManifest } from './test-utils.ts';

const byEn = (nameEn: string) => {
  const found = MOCK_CATALOG.exercises.find((e) => e.nameEn === nameEn);
  if (!found) throw new Error(nameEn);
  return found;
};
const BENCH = byEn('Barbell Bench Press'); // con consejos
const INCLINE = byEn('Incline Dumbbell Press'); // sin consejos
const PULLUP = byEn('Pull-up'); // sin consejos ni medio
const TREADMILL = byEn('Treadmill Run'); // cardio

const ROUTINE: RoutineData = {
  id: '00000000-0000-4000-8000-0000000000a1',
  name: 'Empuje A',
  notes: null,
  position: 0,
  items: [
    { exerciseId: BENCH.id, exerciseSource: 'catalog', target: { sets: 2, reps: 8, weight: { amount: 60, unit: 'kg' } }, restS: 90 },
    { exerciseId: INCLINE.id, exerciseSource: 'catalog', target: { sets: 1, reps: 10 }, restS: null },
    { exerciseId: PULLUP.id, exerciseSource: 'catalog', target: { sets: 1, reps: 6 }, restS: null },
  ],
};

beforeEach(async () => {
  stubMatchMedia();
  stubOnline(true);
  await clearMeta();
  await resetCatalogDb();
  await replaceCatalog(openCatalogDb(), MOCK_CATALOG);
});
afterEach(() => {
  cleanup();
  setManifestSource(null);
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** Medios para el press de banca y el inclinado; el resto del catálogo queda sin demostración. */
function withMedia() {
  const env = setupMedia();
  const { manifest } = makeManifest([{ nameEn: 'Barbell Bench Press' }, { nameEn: 'Incline Dumbbell Press' }]);
  setManifestSource(async () => manifest);
  return { ...env, manifest };
}

describe('Créditos', () => {
  it('sin medios: «Por ahora no hay demostraciones de terceros en esta versión.» (reemplaza la frase de imágenes de terceros)', async () => {
    const { mock } = await seedOwner();
    await renderApp('/cuenta/creditos', withoutSync(mock.fetch));
    expect(await screen.findByText('Por ahora no hay demostraciones de terceros en esta versión.')).toBeTruthy();
    expect(screen.queryByText('Por ahora la ficha no usa imágenes de terceros.')).toBeNull();
  });

  it('con medios: sección «Demostraciones de ejercicios» con Everkinetic y el aviso de licencia', async () => {
    withMedia();
    const { mock } = await seedOwner();
    await renderApp('/cuenta/creditos', withoutSync(mock.fetch));
    const section = await screen.findByRole('region', { name: 'Demostraciones de ejercicios' });
    expect(within(section).getByText(/Everkinetic/u)).toBeTruthy();
    expect(within(section).getByText(/no están bajo la licencia del código/u)).toBeTruthy();
  });
});

describe('Ficha', () => {
  it('con medio muestra el póster sobre el mapa, con crédito, y abre la hoja con la ficha intacta debajo', async () => {
    withMedia();
    const { mock } = await seedOwner();
    await renderApp(`/ejercicios/${BENCH.id}`, withoutSync(mock.fetch));
    const poster = await screen.findByRole('button', { name: 'Ver ejecución: Press de banca con barra' });
    const map = await screen.findByRole('heading', { level: 2, name: 'Músculos que trabaja' });
    expect(poster.compareDocumentPosition(map) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(document.body.textContent).toContain('Ilustraciones: Everkinetic');
    // La ficha sigue teniendo sus consejos propios en la página.
    expect(screen.getByRole('heading', { level: 2, name: 'Consejos de técnica' })).toBeTruthy();
    fireEvent.click(poster);
    expect(await screen.findByRole('dialog', { name: 'Cómo se hace' })).toBeTruthy();
  });

  it('sin medio, aunque tenga consejos, no hay póster', async () => {
    const { mock } = await seedOwner();
    await renderApp(`/ejercicios/${BENCH.id}`, withoutSync(mock.fetch));
    await screen.findByRole('heading', { level: 2, name: 'Consejos de técnica' });
    expect(screen.queryByRole('button', { name: /Ver ejecución/u })).toBeNull();
  });

  it('cardio no muestra el botón y se ve el mapa', async () => {
    withMedia();
    const { mock } = await seedOwner();
    await renderApp(`/ejercicios/${TREADMILL.id}`, withoutSync(mock.fetch));
    await screen.findByText('Sin zona que marcar');
    expect(screen.queryByRole('button', { name: /Ver ejecución/u })).toBeNull();
  });

  it('con medio y sin consejos la hoja trae «Aún no hay consejos» en su pestaña', async () => {
    withMedia();
    const { mock } = await seedOwner();
    await renderApp(`/ejercicios/${INCLINE.id}`, withoutSync(mock.fetch));
    fireEvent.click(await screen.findByRole('button', { name: /Ver ejecución: Press inclinado/u }));
    fireEvent.click(await screen.findByRole('tab', { name: 'Consejos' }));
    expect(within(screen.getByRole('tabpanel', { name: 'Consejos' })).getByText('Aún no hay consejos de técnica para este ejercicio.')).toBeTruthy();
  });
});

describe('Rutina y sesión', () => {
  async function seeded() {
    const seeded = await seedOwner();
    const db = openUserDb(seeded.userId);
    await applyWrites(db, defaultWriteDeps, [{ entity: 'routine', op: 'upsert', data: ROUTINE }]);
    return { ...seeded, db };
  }

  it('la rutina muestra «Ver» solo en los ejercicios con demostración o consejos, con su nombre accesible', async () => {
    withMedia();
    const { mock } = await seeded();
    await renderApp(`/rutinas/${ROUTINE.id}`, withoutSync(mock.fetch));
    expect(await screen.findByRole('button', { name: 'Ver ejecución: Press de banca con barra' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Ver ejecución: Press inclinado con mancuernas' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Ver ejecución: Dominadas/u })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Ver ejecución: Press de banca con barra' }));
    expect(await screen.findByRole('dialog', { name: 'Cómo se hace' })).toBeTruthy();
  });

  it('en la sesión la hoja deja el descanso y la sesión intactos, y devuelve el foco al botón', async () => {
    withMedia();
    const { mock, db } = await seeded();
    await renderApp('/', mock.fetch);
    await screen.findByRole('heading', { name: 'Empuje A' });
    fireEvent.click(await screen.findByRole('button', { name: 'Empezar sesión' }));
    fireEvent.click((await screen.findAllByRole('button', { name: 'Serie hecha' }))[0] as HTMLElement);
    await screen.findByRole('region', { name: 'Descanso' });
    const before = await db.workoutSets.toArray();

    const button = await screen.findByRole('button', { name: 'Ver ejecución: Press de banca con barra' });
    button.focus();
    fireEvent.click(button);
    const dialog = await screen.findByRole('dialog', { name: 'Cómo se hace' });
    expect(within(dialog).getByText(/^Descanso \d:\d\d · sigue corriendo$/u)).toBeTruthy();

    fireEvent.keyDown(dialog, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(button));
    // El descanso sigue y no se perdió ninguna serie.
    expect(screen.getByRole('region', { name: 'Descanso' })).toBeTruthy();
    expect(await db.workoutSets.toArray()).toEqual(before);
    expect(screen.getByRole('button', { name: 'Hecha' })).toBeTruthy();
  });
});

describe('Ajustes', () => {
  it('muestra la tarjeta Demostraciones con el interruptor activado por defecto', async () => {
    withMedia();
    localStorage.clear();
    const { mock } = await seedOwner();
    await renderApp('/cuenta', withoutSync(mock.fetch));
    const toggle = await screen.findByRole('switch', { name: /Guardar demostraciones para usar sin conexión/u });
    expect(toggle.getAttribute('aria-checked')).toBe('true');
  });

  it('sin medios no muestra la tarjeta', async () => {
    const { mock } = await seedOwner();
    await renderApp('/cuenta', withoutSync(mock.fetch));
    await screen.findByRole('heading', { level: 1, name: 'Cuenta y ajustes' }).catch(() => screen.findByRole('heading', { level: 1 }));
    expect(screen.queryByRole('switch', { name: /Guardar demostraciones/u })).toBeNull();
  });
});

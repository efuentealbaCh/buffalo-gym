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

describe('huecos del producto (bugs reportados en 17a)', () => {
  // BUG CA-33: el detalle de una sesión terminada solo permite eliminarla, no corregirla.
  // Quitar `.fails` cuando `SessionDetailPage.tsx` ofrezca la corrección.
  it.fails('CA-33: una sesión del historial se puede corregir', async () => {
    const { mock, userId } = await seedOwner();
    const db = openUserDb(userId);
    const id = '00000000-0000-4000-8000-000000000001';
    await db.workouts.put({ id, routineId: null, routineName: 'Pecho', startedAt: '2026-12-06T15:00:00.000Z', endedAt: '2026-12-06T16:00:00.000Z', status: 'finished', notes: null });
    await renderApp(`/progreso/sesion/${id}`, withoutSync(mock.fetch));
    await screen.findByRole('button', { name: 'Eliminar sesión' });
    const edit = [...screen.queryAllByRole('button', { name: /editar|corregir/iu }), ...screen.queryAllByRole('link', { name: /editar|corregir/iu })];
    expect(edit.length).toBeGreaterThan(0);
  });

  // BUG CA-11: no existe la sección de créditos; la atribución solo aparece en cada ficha.
  it.fails('CA-11: hay una sección de créditos alcanzable desde la cuenta', async () => {
    const { mock } = await seedOwner();
    await renderApp('/cuenta', mock.fetch);
    await screen.findByRole('link', { name: /Mis dispositivos/u });
    expect(screen.queryByRole('link', { name: /créditos/iu })).not.toBeNull();
  });
});

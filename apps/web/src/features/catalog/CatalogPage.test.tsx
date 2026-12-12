import 'fake-indexeddb/auto';
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { MOCK_CATALOG } from '../../api/mock/catalog-fixture.ts';
import { clearMeta } from '../../local-db/meta.ts';
import { renderApp } from '../../test/render.tsx';
import { resetCatalogDb, seedOwner, withoutSync } from '../../test/seed.ts';

beforeEach(async () => {
  await clearMeta();
  await resetCatalogDb();
});
afterEach(cleanup);

const names = () => screen.getAllByRole('listitem').map((li) => li.querySelector('b')?.textContent).filter(Boolean);

describe('Catálogo (CA-08, CA-09, CA-15, CA-73)', () => {
  it('descarga la semilla, la guarda en IndexedDB y la lista con su ilustración y contador', async () => {
    const { mock } = await seedOwner();
    await renderApp('/ejercicios', mock.fetch);
    expect(await screen.findByText(`${MOCK_CATALOG.exercises.length} ejercicios`)).toBeTruthy();
    expect(names()).toContain('Dominadas');
    expect(document.querySelectorAll('.ex-list img').length).toBe(MOCK_CATALOG.exercises.length);
  });

  it('busca sin distinguir mayúsculas ni tildes, por nombre y alias', async () => {
    const { mock } = await seedOwner();
    await renderApp('/ejercicios', mock.fetch);
    const search = await screen.findByRole('searchbox', { name: 'Buscar ejercicio' });
    await screen.findByText(`${MOCK_CATALOG.exercises.length} ejercicios`);
    fireEvent.change(search, { target: { value: 'BICEPS' } });
    await waitFor(() => expect(names()).toEqual(['Curl de bíceps con mancuernas']));
    fireEvent.change(search, { target: { value: 'lagartijas' } });
    await waitFor(() => expect(names()).toEqual(['Flexiones']));
  });

  it('combina parte del cuerpo y equipamiento; sin resultados ofrece limpiar y crear', async () => {
    const { mock } = await seedOwner();
    await renderApp('/ejercicios', mock.fetch);
    await screen.findByText(`${MOCK_CATALOG.exercises.length} ejercicios`);
    fireEvent.click(screen.getByRole('button', { name: 'Espalda' }));
    await waitFor(() => expect(screen.getByText('3 ejercicios')).toBeTruthy());
    fireEvent.change(screen.getByLabelText('Equipamiento'), { target: { value: 'pullup_bar' } });
    await waitFor(() => expect(names()).toEqual(['Dominadas']));
    fireEvent.change(screen.getByLabelText('Equipamiento'), { target: { value: 'treadmill' } });
    expect(await screen.findByRole('heading', { name: 'No encontramos ese ejercicio' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Crear ejercicio propio' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Limpiar filtros' }));
    expect(await screen.findByText(`${MOCK_CATALOG.exercises.length} ejercicios`)).toBeTruthy();
  });

  it('«Mi gimnasio» deja solo lo que se puede hacer con mi equipamiento y se puede desactivar', async () => {
    const { mock } = await seedOwner();
    await renderApp('/ejercicios', mock.fetch);
    await screen.findByText(`${MOCK_CATALOG.exercises.length} ejercicios`);
    fireEvent.click(screen.getByRole('button', { name: 'Elegir mi equipamiento' }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(within(dialog).getByRole('checkbox', { name: 'Mancuernas' }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cerrar' }));
    fireEvent.click(screen.getByRole('button', { name: 'Mi gimnasio' }));
    await waitFor(() => expect(names().sort()).toEqual(['Burpees', 'Curl de bíceps con mancuernas', 'Elevaciones laterales', 'Flexiones', 'Plancha']));
    fireEvent.click(screen.getByRole('button', { name: 'Mi gimnasio' }));
    expect(await screen.findByText(`${MOCK_CATALOG.exercises.length} ejercicios`)).toBeTruthy();
  });

  it('sin catálogo en el servidor (404) muestra el estado vacío con su mensaje', async () => {
    const { mock } = await seedOwner({ catalog: 'none' });
    await renderApp('/ejercicios', mock.fetch);
    expect(await screen.findByRole('heading', { name: 'Aún no hay catálogo' })).toBeTruthy();
    expect(screen.getByText(/Cuando el dueño cargue los ejercicios/u)).toBeTruthy();
  });

  it('sin red conserva el catálogo guardado y avisa', async () => {
    const { mock } = await seedOwner();
    const first = await renderApp('/ejercicios', mock.fetch);
    await screen.findByText(`${MOCK_CATALOG.exercises.length} ejercicios`);
    first.unmount();
    const offlineCatalog: typeof fetch = async (input, init) => {
      if (String(input).endsWith('/catalog')) throw new TypeError('offline');
      return mock.fetch(input, init);
    };
    await renderApp('/ejercicios', offlineCatalog);
    expect(await screen.findByText('La descarga quedó incompleta')).toBeTruthy();
    expect(await screen.findByText(`${MOCK_CATALOG.exercises.length} ejercicios`)).toBeTruthy();
  });
});

describe('Ejercicio propio y ficha (CA-10, CA-12, CA-13, CA-14)', () => {
  it('valida el formulario y crea un ejercicio propio que se puede buscar y abrir', async () => {
    const { mock } = await seedOwner();
    await renderApp('/ejercicios', mock.fetch);
    await screen.findByText(`${MOCK_CATALOG.exercises.length} ejercicios`);
    fireEvent.click(screen.getByRole('button', { name: 'Ejercicio propio' }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Guardar ejercicio' }));
    expect(await within(dialog).findByText('Escribe un nombre.')).toBeTruthy();
    expect(within(dialog).getByText('Elige el músculo principal.')).toBeTruthy();
    expect(within(dialog).getByText('Elige al menos un equipamiento.')).toBeTruthy();

    fireEvent.change(within(dialog).getByLabelText('Nombre'), { target: { value: 'Remo en TRX' } });
    fireEvent.change(within(dialog).getByLabelText('Parte del cuerpo'), { target: { value: 'back' } });
    fireEvent.change(within(dialog).getByLabelText('Músculo principal'), { target: { value: 'lats' } });
    fireEvent.click(within(dialog).getByRole('checkbox', { name: 'Anillas' }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Guardar ejercicio' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Remo en TRX' })).toBeTruthy();
    expect(screen.getByText('Propio')).toBeTruthy();
  });

  it('la ficha muestra datos y el mapa muscular con su nombre accesible (CA-93, CA-104); favorito, nota y alias se guardan', async () => {
    const { mock } = await seedOwner();
    const bench = MOCK_CATALOG.exercises[0];
    if (!bench) throw new Error('semilla vacía');
    await renderApp(`/ejercicios/${bench.id}`, mock.fetch);
    expect(await screen.findByRole('heading', { level: 1, name: bench.name })).toBeTruthy();
    expect(screen.getByRole('img', { name: /^Press de banca con barra\. Principal: Pectoral;/u })).toBeTruthy();
    expect(screen.queryByRole('img', { name: /Ilustración genérica/u })).toBeNull();
    expect(screen.getByText('Barbell Bench Press')).toBeTruthy();
    expect(screen.getByText('Datos: Lista propia de Buffalo Gym, licencia Apache-2.0')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Favorito' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Favorito' }).getAttribute('aria-pressed')).toBe('true'));

    fireEvent.change(screen.getByLabelText('Nuevo alias'), { target: { value: 'pecho plano' } });
    fireEvent.click(screen.getByRole('button', { name: 'Agregar' }));
    expect(await screen.findByText('pecho plano')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Nota (opcional)'), { target: { value: 'codos a 45 grados' } });
    fireEvent.blur(screen.getByLabelText('Nota (opcional)'));
    fireEvent.click(screen.getByRole('link', { name: 'Volver' }));
    fireEvent.change(await screen.findByRole('searchbox', { name: 'Buscar ejercicio' }), { target: { value: 'plano' } });
    await waitFor(() => expect(names()).toContain(bench.name));
  });

  it('un ejercicio inexistente muestra «no encontrado» con un camino de vuelta', async () => {
    const { mock } = await seedOwner();
    await renderApp('/ejercicios/00000000-0000-4000-8000-0000000000aa', mock.fetch);
    expect(await screen.findByRole('heading', { name: 'No encontramos este ejercicio' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Ir a Ejercicios' })).toBeTruthy();
  });
});

describe('ficha de ejercicio antes del primer pull exitoso (B1)', () => {
  it('no deja marcar favorito ni escribir nota o alias hasta que el dispositivo sincronice', async () => {
    const { mock } = await seedOwner({ synced: false });
    const exercise = MOCK_CATALOG.exercises[0];
    await renderApp(`/ejercicios/${exercise?.id}`, withoutSync(mock.fetch));
    const star = await screen.findByRole('button', { name: 'Favorito' });
    expect((star as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByLabelText('Nota (opcional)') as HTMLTextAreaElement).disabled).toBe(true);
    expect(screen.getAllByText(/cuando termine la primera sincronización/u).length).toBeGreaterThan(0);
  });
});

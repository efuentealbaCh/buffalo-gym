import 'fake-indexeddb/auto';
import type { RoutineData } from '@app/shared';
import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MOCK_CATALOG } from '../api/mock/catalog-fixture.ts';
import { openCatalogDb, replaceCatalog } from '../local-db/catalog-db.ts';
import { clearMeta } from '../local-db/meta.ts';
import { openUserDb } from '../local-db/user-db.ts';
import { applyWrites, defaultWriteDeps } from '../local-db/writes.ts';
import { setUpdateAvailable } from '../pwa/update.ts';
import { renderApp } from '../test/render.tsx';
import { resetCatalogDb, seedOwner, withoutSync } from '../test/seed.ts';

const [BENCH, , , PULLUP] = MOCK_CATALOG.exercises;
if (!BENCH || !PULLUP) throw new Error('semilla incompleta');
const BENCH_ID = BENCH.id;
const BENCH_NAME = BENCH.name;
const PULLUP_NAME = PULLUP.name;
const ROUTINE: RoutineData = {
  id: '00000000-0000-4000-8000-0000000000a1',
  name: 'Empuje A',
  notes: null,
  position: 0,
  items: [
    { exerciseId: BENCH_ID, exerciseSource: 'catalog', target: { sets: 2, reps: 8, weight: { amount: 60, unit: 'kg' } }, restS: 90 },
    { exerciseId: PULLUP.id, exerciseSource: 'catalog', target: { sets: 1, reps: 6 }, restS: null },
  ],
};

beforeEach(async () => {
  await clearMeta();
  await resetCatalogDb();
  await replaceCatalog(openCatalogDb(), MOCK_CATALOG);
  localStorage.clear();
});
afterEach(() => {
  setUpdateAvailable(false);
  cleanup();
  vi.restoreAllMocks();
});

async function seedRoutine() {
  const seeded = await seedOwner();
  const db = openUserDb(seeded.userId);
  await applyWrites(db, defaultWriteDeps, [{ entity: 'routine', op: 'upsert', data: ROUTINE }]);
  return { ...seeded, db };
}

async function startSession() {
  const { mock, db } = await seedRoutine();
  await renderApp('/', withoutSync(mock.fetch));
  await screen.findByRole('heading', { name: 'Empuje A' });
  fireEvent.click(await screen.findByRole('button', { name: /^Empezar sesión/u }));
  await screen.findByRole('heading', { level: 1, name: 'Empuje A' });
  return { mock, db };
}

describe('título del documento por pantalla (A3)', () => {
  it('cada pantalla pone su nombre en document.title', async () => {
    const { mock } = await seedOwner();
    const { router } = await renderApp('/rutinas', withoutSync(mock.fetch));
    await screen.findByRole('heading', { level: 1, name: 'Rutinas' });
    await waitFor(() => expect(document.title).toBe('Rutinas · Buffalo Gym'));
    await act(async () => void router.navigate({ to: '/cuenta' }));
    await screen.findByRole('heading', { level: 1, name: 'Cuenta y ajustes' });
    await waitFor(() => expect(document.title).toBe('Cuenta y ajustes · Buffalo Gym'));
  });
});

describe('el foco no cae al body (A2)', () => {
  it('al pasar al resumen el foco va al título del resumen', async () => {
    await startSession();
    fireEvent.click((await screen.findAllByRole('button', { name: 'Serie hecha' }))[0] as HTMLElement);
    await screen.findByRole('button', { name: 'Hecha' });
    fireEvent.click(screen.getByRole('button', { name: 'Terminar' }));
    const title = await screen.findByRole('heading', { level: 1, name: 'Resumen de la sesión' });
    await waitFor(() => expect(document.activeElement).toBe(title));
  });

  it('al quitar una serie el foco queda en el ejercicio, no en el body', async () => {
    await startSession();
    const remove = (await screen.findAllByRole('button', { name: /^Quitar serie 1/u }))[0] as HTMLElement;
    remove.focus();
    fireEvent.click(remove);
    const heading = await screen.findByRole('heading', { level: 2, name: BENCH_NAME });
    await waitFor(() => expect(document.activeElement).toBe(heading));
  });

  it('al saltar el descanso el foco va al título de la pantalla', async () => {
    await startSession();
    fireEvent.click((await screen.findAllByRole('button', { name: 'Serie hecha' }))[0] as HTMLElement);
    const rest = await screen.findByRole('region', { name: 'Descanso' });
    const skip = within(rest).getByRole('button', { name: 'Saltar descanso' });
    skip.focus();
    fireEvent.click(skip);
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Descanso' })).toBeNull());
    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1, name: 'Empuje A' }));
  });

  it('al quitar un ejercicio de la rutina el foco va al título de la sección', async () => {
    const { mock } = await seedRoutine();
    await renderApp(`/rutinas/${ROUTINE.id}`, withoutSync(mock.fetch));
    const remove = (await screen.findAllByRole('button', { name: /^Quitar ejercicio/u }))[0] as HTMLElement;
    remove.focus();
    fireEvent.click(remove);
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('heading', { level: 2, name: 'Ejercicios' })));
  });

  it('al eliminar una rutina el foco va al título de Rutinas', async () => {
    const { mock } = await seedRoutine();
    await renderApp('/rutinas', withoutSync(mock.fetch));
    fireEvent.click(await screen.findByRole('button', { name: 'Rutina: Empuje A' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Eliminar' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Eliminar', hidden: false }));
    await screen.findByText('Rutina eliminada.');
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1, name: 'Rutinas' })));
  });

  it('al quitar un alias el foco va al campo de nuevo alias', async () => {
    const { mock, db } = await seedRoutine();
    await applyWrites(db, defaultWriteDeps, [
      { entity: 'exercisePref', op: 'upsert', data: { exerciseId: BENCH_ID, exerciseSource: 'catalog', favorite: false, note: null, aliases: ['plano'] } },
    ]);
    await renderApp(`/ejercicios/${BENCH_ID}`, withoutSync(mock.fetch));
    const remove = await screen.findByRole('button', { name: 'Quitar el alias plano' });
    await waitFor(() => expect((remove as HTMLButtonElement).disabled).toBe(false));
    remove.focus();
    fireEvent.click(remove);
    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('Nuevo alias')));
  });
});

describe('editor de rutina: números inválidos (A4)', () => {
  it('«abc» o un valor fuera de rango muestra el error junto al campo y no se pierde en silencio', async () => {
    const { mock } = await seedRoutine();
    await renderApp(`/rutinas/${ROUTINE.id}`, withoutSync(mock.fetch));
    const sets = (await screen.findAllByLabelText('Series'))[0] as HTMLInputElement;
    fireEvent.change(sets, { target: { value: 'abc' } });
    fireEvent.blur(sets);
    expect(sets.value).toBe('abc');
    expect(sets.getAttribute('aria-invalid')).toBe('true');
    const error = await screen.findByText(/Escribe un número entero entre 1 y 99/u);
    expect(sets.getAttribute('aria-describedby')).toContain(error.closest('[id]')?.id ?? 'x');
    fireEvent.change(sets, { target: { value: '100' } });
    fireEvent.blur(sets);
    expect(sets.getAttribute('aria-invalid')).toBe('true');
    fireEvent.change(sets, { target: { value: '4' } });
    fireEvent.blur(sets);
    expect(sets.getAttribute('aria-invalid')).toBeNull();
    expect(screen.queryByText(/Escribe un número entero entre 1 y 99/u)).toBeNull();
  });

  it('con un campo inválido no guarda y lleva el foco al primer campo inválido', async () => {
    const { mock, db } = await seedRoutine();
    await renderApp(`/rutinas/${ROUTINE.id}`, withoutSync(mock.fetch));
    const sets = (await screen.findAllByLabelText('Series'))[0] as HTMLInputElement;
    fireEvent.change(sets, { target: { value: 'abc' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar rutina' }));
    await waitFor(() => expect(document.activeElement).toBe(sets));
    expect((await db.routines.get(ROUTINE.id))?.items[0]?.target?.sets).toBe(2);
  });

  it('sin nombre el foco va al campo de nombre', async () => {
    const { mock } = await seedOwner();
    await renderApp('/rutinas/nueva', withoutSync(mock.fetch));
    fireEvent.click(await screen.findByRole('button', { name: 'Guardar rutina' }));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('Nombre de la rutina')));
  });
});

describe('nombres y agrupación (M3, M4)', () => {
  it('cada serie es un grupo con el nombre del ejercicio y la serie', async () => {
    await startSession();
    expect(await screen.findByRole('group', { name: `${BENCH_NAME}: serie 1 de 2` })).toBeTruthy();
    expect(screen.getByRole('group', { name: `${BENCH_NAME}: serie 2 de 2` })).toBeTruthy();
    expect(screen.getByRole('group', { name: `${PULLUP_NAME}: serie 1 de 1` })).toBeTruthy();
    const first = screen.getByRole('group', { name: `${BENCH_NAME}: serie 1 de 2` });
    expect(within(first).getByLabelText('Peso (kg)')).toBeTruthy();
    expect(within(first).getByRole('button', { name: 'Serie hecha' })).toBeTruthy();
  });

  it('en el editor de rutina cada ejercicio es un grupo con su nombre', async () => {
    const { mock } = await seedRoutine();
    await renderApp(`/rutinas/${ROUTINE.id}`, withoutSync(mock.fetch));
    const group = await screen.findByRole('group', { name: BENCH_NAME });
    expect(within(group).getByLabelText('Series')).toBeTruthy();
    expect(within(group).getByRole('button', { name: 'Quitar ejercicio' })).toBeTruthy();
  });

  it('en la lista de rutinas, «Empezar sesión» dice a qué rutina pertenece', async () => {
    const { mock } = await seedRoutine();
    await renderApp('/rutinas', withoutSync(mock.fetch));
    const group = await screen.findByRole('group', { name: 'Empuje A' });
    expect(within(group).getByRole('button', { name: /Empezar sesión/u })).toBeTruthy();
  });

  it('«−15 s» y «+15 s»: el nombre accesible empieza por el texto visible', async () => {
    await startSession();
    fireEvent.click((await screen.findAllByRole('button', { name: 'Serie hecha' }))[0] as HTMLElement);
    const rest = await screen.findByRole('region', { name: 'Descanso' });
    const minus = within(rest).getByRole('button', { name: /^−15 s/u });
    const plus = within(rest).getByRole('button', { name: /^\+15 s/u });
    expect(minus.textContent).toBe('−15 s');
    expect(plus.textContent).toBe('+15 s');
  });

  it('el botón de la serie dice su estado con el texto y no repite aria-pressed', async () => {
    await startSession();
    const button = (await screen.findAllByRole('button', { name: 'Serie hecha' }))[0] as HTMLElement;
    fireEvent.click(button);
    const done = await screen.findByRole('button', { name: 'Hecha' });
    expect(done.getAttribute('aria-pressed')).toBeNull();
  });
});

describe('regiones de estado siempre montadas (M5)', () => {
  it('el aviso de versión nueva tiene su región antes de que aparezca el texto', async () => {
    const { mock } = await seedOwner();
    await renderApp('/', withoutSync(mock.fetch));
    await screen.findByRole('heading', { level: 1, name: /Hola/u });
    const regions = screen.getAllByRole('status').filter((r) => r.getAttribute('data-region') === 'update');
    expect(regions).toHaveLength(1);
    expect(regions[0]?.textContent).toBe('');
    act(() => setUpdateAvailable(true, () => undefined));
    await waitFor(() => expect(regions[0]?.textContent).toContain('Hay una versión nueva'));
  });

  it('la barra de deshacer de Rutinas tiene su región antes de eliminar', async () => {
    const { mock } = await seedRoutine();
    await renderApp('/rutinas', withoutSync(mock.fetch));
    await screen.findByRole('button', { name: 'Rutina: Empuje A' });
    const region = document.querySelector('[data-region="undo"]');
    expect(region?.getAttribute('role')).toBe('status');
    expect(region?.textContent).toBe('');
    fireEvent.click(screen.getByRole('button', { name: 'Rutina: Empuje A' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Eliminar' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Eliminar', hidden: false }));
    await waitFor(() => expect(region?.textContent).toContain('Rutina eliminada.'));
  });

  it('el fin del descanso se anuncia en una región que ya estaba en la pantalla', async () => {
    await startSession();
    const region = document.querySelector('[data-region="rest"]');
    expect(region?.getAttribute('role')).toBe('status');
    expect(region?.textContent).toBe('');
  });
});

describe('copiar enlace sin permiso (M6)', () => {
  it('si el portapapeles falla, no dice «Copiado»', async () => {
    Object.defineProperty(navigator, 'userAgent', { value: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/120.0 Mobile/15E148 Safari/604.1', configurable: true });
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: vi.fn().mockRejectedValue(new Error('denied')) }, configurable: true });
    const { mock } = await seedOwner();
    await renderApp('/instalar', mock.fetch);
    fireEvent.click(await screen.findByRole('button', { name: 'Copiar enlace' }));
    expect(await screen.findByText('No se pudo copiar el enlace. Cópialo desde la barra de direcciones.')).toBeTruthy();
    expect(screen.queryByText('Copiado')).toBeNull();
  });
});

describe('errores que no se quedan en silencio (M8)', () => {
  async function detail() {
    const { mock, db } = await seedRoutine();
    await renderApp(`/ejercicios/${BENCH_ID}`, withoutSync(mock.fetch));
    await screen.findByRole('heading', { level: 1, name: BENCH_NAME });
    return db;
  }
  const addAlias = (value: string) => {
    fireEvent.change(screen.getByLabelText('Nuevo alias'), { target: { value } });
    fireEvent.click(screen.getByRole('button', { name: 'Agregar' }));
  };

  it('un alias repetido avisa y queda asociado al campo', async () => {
    await detail();
    addAlias('plano');
    await screen.findByText('plano');
    addAlias('plano');
    const input = screen.getByLabelText('Nuevo alias');
    expect(await screen.findByText('Ya tienes ese alias.')).toBeTruthy();
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toContain(screen.getByText('Ya tienes ese alias.').closest('[id]')?.id ?? 'x');
  });

  it('al llegar al límite de alias avisa en vez de ignorar el botón', async () => {
    const db = await detail();
    await applyWrites(db, defaultWriteDeps, [
      { entity: 'exercisePref', op: 'upsert', data: { exerciseId: BENCH_ID, exerciseSource: 'catalog', favorite: false, note: null, aliases: Array.from({ length: 10 }, (_, i) => `a${i}`) } },
    ]);
    await screen.findByText('a9');
    addAlias('otro');
    expect(await screen.findByText('Puedes tener hasta 10 alias por ejercicio.')).toBeTruthy();
  });

  it('una rutina llena explica por qué no deja agregar más ejercicios', async () => {
    const { mock, db } = await seedRoutine();
    const items = Array.from({ length: 50 }, () => ROUTINE.items[0]!);
    await applyWrites(db, defaultWriteDeps, [{ entity: 'routine', op: 'upsert', data: { ...ROUTINE, items } }]);
    await renderApp(`/rutinas/${ROUTINE.id}`, withoutSync(mock.fetch));
    const add = await screen.findByRole('button', { name: 'Agregar ejercicio' });
    fireEvent.click(add);
    expect(await screen.findByText(/hasta 50 ejercicios/u)).toBeTruthy();
    expect(add.getAttribute('aria-describedby')).toBeTruthy();
  });

  it('el error de «agrega al menos un ejercicio» queda asociado al botón que lo resuelve', async () => {
    const { mock } = await seedOwner();
    await renderApp('/rutinas/nueva', withoutSync(mock.fetch));
    fireEvent.click(await screen.findByRole('button', { name: 'Guardar rutina' }));
    const message = await screen.findByText('Agrega al menos un ejercicio.');
    const add = screen.getByRole('button', { name: 'Agregar ejercicio' });
    expect(add.getAttribute('aria-describedby')).toContain(message.closest('[id]')?.id ?? 'x');
  });
});

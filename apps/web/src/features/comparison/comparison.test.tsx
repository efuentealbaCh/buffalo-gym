import 'fake-indexeddb/auto';
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import consentDoc from '../../../../../docs/legal/consentimientos.md?raw';
import { MOCK_CATALOG } from '../../api/mock/catalog-fixture.ts';
import { clearMeta } from '../../local-db/meta.ts';
import { renderApp } from '../../test/render.tsx';
import { resetCatalogDb, seedOwner } from '../../test/seed.ts';
import { SHARING_CONSENT_VERSION } from './consent.ts';

beforeEach(async () => {
  await clearMeta();
  await resetCatalogDb();
});
afterEach(() => {
  cleanup();
  Object.defineProperty(navigator, 'onLine', { value: true, configurable: true });
});

const BENCH = MOCK_CATALOG.exercises[0]!;
const PASSWORD = 'clave-larga-1';
const DEVICE = { name: 'Android', formFactor: 'phone', os: 'android', appMode: 'browser' } as const;
const LEGAL = { acceptTerms: true, acceptPrivacy: true, adult: true, termsVersion: '1.0-borrador', privacyVersion: '1.0-borrador' } as const;

type Api = Awaited<ReturnType<typeof seedOwner>>['api'];

const as = (api: Api, username: 'dueno' | 'beto') => api.auth.login({ username, password: PASSWORD, device: DEVICE });

/** Una sesión terminada con una serie de press de banca, para quien tenga la sesión abierta. */
async function logBench(api: Api, amount: number, unit: 'kg' | 'lb', reps: number) {
  const at = new Date().toISOString();
  const workoutId = crypto.randomUUID();
  const entryId = crypto.randomUUID();
  const setId = crypto.randomUUID();
  const mutation = (entity: 'workout' | 'workoutExercise' | 'workoutSet', id: string, data: Record<string, unknown>) => ({ mutationId: crypto.randomUUID(), entity, op: 'upsert' as const, id, clientUpdatedAt: at, data });
  const { results } = await api.sync.push({
    mutations: [
      mutation('workout', workoutId, { id: workoutId, status: 'finished', routineId: null, routineName: null, startedAt: at, endedAt: at, note: 'nota secreta' }),
      mutation('workoutExercise', entryId, { id: entryId, workoutId, position: 0, exerciseId: BENCH.id, exerciseSource: 'catalog', exerciseName: BENCH.name, trackingType: 'weight_reps', restSeconds: 90 }),
      mutation('workoutSet', setId, { id: setId, workoutExerciseId: entryId, position: 0, isWarmup: false, weight: { amount, unit }, reps, durationS: null, distanceM: null, doneAt: at }),
    ],
  } as never);
  expect(results.map((r) => r.status)).toEqual(['applied', 'applied', 'applied']);
}

/** Dueña (sesión final) y Beto, sin conexión entre ellos todavía. */
async function world() {
  const seeded = await seedOwner();
  const { api } = seeded;
  const invitation = await api.invitations.create();
  await api.auth.register({ invitationCode: invitation.code, username: 'beto', displayName: 'Beto', password: PASSWORD, legal: LEGAL, device: DEVICE });
  await as(api, 'dueno');
  return seeded;
}

/** Con una conexión activa y la sesión de la dueña. */
async function connected(peer: { records?: boolean; consistency?: boolean } = {}) {
  const seeded = await world();
  const { api } = seeded;
  const { connection } = await api.connections.create('beto');
  await as(api, 'beto');
  await api.connections.accept(connection.id);
  await api.connections.putSharing(connection.id, { records: false, consistency: false, hiddenExerciseIds: [], ...peer });
  await as(api, 'dueno');
  return { ...seeded, id: connection.id };
}

const mine = async (api: Api) => (await api.connections.list()).connections[0]?.mine;
const sw = (name: string) => screen.findByRole('switch', { name: new RegExp(`^${name}`) });
const goOffline = () => {
  Object.defineProperty(navigator, 'onLine', { value: false, configurable: true });
  window.dispatchEvent(new Event('offline'));
};

describe('Amigos y conexiones (CA-51, CA-55)', () => {
  it('sin conexiones invita a invitar, y la solicitud enviada se puede cancelar', async () => {
    const { mock, api } = await world();
    await renderApp('/amigos', mock.fetch);
    expect(await screen.findByRole('heading', { name: 'Aún no te conectas con nadie' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Invitar a un amigo' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/verá tu nombre visible/)).toBeTruthy();
    fireEvent.change(within(dialog).getByLabelText('Nombre de usuario exacto'), { target: { value: 'beto' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Enviar solicitud' }));
    expect(await screen.findByText('Esperando respuesta')).toBeTruthy();
    expect(screen.getByText('Beto')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    await waitFor(async () => expect((await api.connections.list()).connections).toEqual([]));
    expect(await screen.findByRole('heading', { name: 'Aún no te conectas con nadie' })).toBeTruthy();
  });

  it.each([
    ['nadie', 'No hay una cuenta activa con ese nombre de usuario.'],
    ['dueno', 'No puedes invitarte a ti mismo.'],
    ['x', 'Usa de 3 a 30 caracteres: minúsculas, números, punto, guion o guion bajo.'],
  ])('invitar a «%s» marca el campo', async (username, message) => {
    const { mock } = await world();
    await renderApp('/amigos', mock.fetch);
    fireEvent.click(await screen.findByRole('button', { name: 'Invitar a un amigo' }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Nombre de usuario exacto'), { target: { value: username } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Enviar solicitud' }));
    expect(await within(dialog).findByText(message)).toBeTruthy();
    expect(within(dialog).getByLabelText('Nombre de usuario exacto').getAttribute('aria-invalid')).toBe('true');
  });

  it('una segunda solicitud a la misma persona avisa que ya existe', async () => {
    const { mock, api } = await world();
    await api.connections.create('beto');
    await renderApp('/amigos', mock.fetch);
    fireEvent.click(await screen.findByRole('button', { name: 'Invitar a un amigo' }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Nombre de usuario exacto'), { target: { value: 'beto' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Enviar solicitud' }));
    expect(await within(dialog).findByText('Ya tienes una conexión o una solicitud con esa persona.')).toBeTruthy();
  });

  it('aceptar una solicitud explica qué se comparte y queda sin nada compartido', async () => {
    const { mock, api } = await world();
    await as(api, 'beto');
    await api.connections.create('dueno');
    await as(api, 'dueno');
    await renderApp('/amigos', mock.fetch);
    fireEvent.click(await screen.findByRole('button', { name: 'Revisar solicitud' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('heading', { name: 'Beto quiere conectarse' })).toBeTruthy();
    expect(dialog.textContent).toContain('no se comparte nada todavía');
    expect(dialog.textContent).toContain('Nunca se comparten tus notas');
    expect(dialog.textContent).not.toContain('**');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Aceptar conexión' }));
    expect(await screen.findByRole('link', { name: /Beto/ })).toBeTruthy();
    expect(screen.getByText('Aún no comparten nada')).toBeTruthy();
    expect(await mine(api)).toEqual({ records: false, consistency: false, hiddenExerciseIds: [] });
  });

  it('rechazar una solicitud no comparte nada', async () => {
    const { mock, api } = await world();
    await as(api, 'beto');
    await api.connections.create('dueno');
    await as(api, 'dueno');
    await renderApp('/amigos', mock.fetch);
    fireEvent.click(await screen.findByRole('button', { name: 'Revisar solicitud' }));
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Rechazar' }));
    expect(await screen.findByText('Rechazaste la solicitud. No se compartió nada.')).toBeTruthy();
    expect((await api.connections.list()).connections).toEqual([]);
  });

  it('muestra el aviso neutro de quien dejó de compartir y se puede descartar', async () => {
    const { mock, api, id } = await connected();
    await as(api, 'beto');
    await api.connections.remove(id);
    await as(api, 'dueno');
    await renderApp('/amigos', mock.fetch);
    expect(await screen.findByText('Beto dejó de compartir.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Entendido' }));
    await waitFor(() => expect(screen.queryByText('Beto dejó de compartir.')).toBeNull());
    expect((await api.connections.list()).notices).toEqual([]);
  });

  it('si falla la carga ofrece reintentar', async () => {
    const { mock } = await world();
    let fail = true;
    const flaky: typeof fetch = (input, init) => (fail && String(input).endsWith('/connections') ? Promise.reject(new TypeError('x')) : mock.fetch(input, init));
    await renderApp('/amigos', flaky);
    expect(await screen.findByText('No se pudo traer tus conexiones')).toBeTruthy();
    fail = false;
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByRole('heading', { name: 'Aún no te conectas con nadie' })).toBeTruthy();
  });

  it('sin conexión no muestra datos de otras personas', async () => {
    const { mock } = await connected({ records: true });
    await renderApp('/amigos', mock.fetch);
    await screen.findByRole('link', { name: /Beto/ });
    goOffline();
    expect(await screen.findByText(/Las conexiones necesitan conexión/)).toBeTruthy();
    expect(screen.queryByText(/Beto/)).toBeNull();
  });

  it('se llega desde Progreso y desde Cuenta', async () => {
    const { mock } = await world();
    const first = await renderApp('/progreso', mock.fetch);
    expect(await screen.findByRole('link', { name: /Compararte con amigos/ })).toBeTruthy();
    first.unmount();
    await renderApp('/cuenta', mock.fetch);
    expect((await screen.findByRole('link', { name: /Amigos y conexiones/ })).getAttribute('href')).toBe('/amigos');
  });
});

describe('Lo que compartes (CA-54, CA-55, NF-13)', () => {
  it('todo nace apagado y encender una categoría exige confirmar el consentimiento', async () => {
    const { mock, api, id } = await connected();
    await renderApp(`/amigos/${id}`, mock.fetch);
    const records = (await sw('Récords')) as HTMLInputElement;
    expect(records.checked).toBe(false);
    expect(((await sw('Constancia')) as HTMLInputElement).checked).toBe(false);
    expect(screen.getByText(/Notas, alias, ejercicios propios, peso corporal/)).toBeTruthy();

    fireEvent.click(records);
    let dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('heading', { name: '¿Compartir tus récords con Beto?' })).toBeTruthy();
    expect(within(dialog).getByText(`Consentimiento versión ${SHARING_CONSENT_VERSION}`)).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: 'No compartir' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect((await mine(api))?.records).toBe(false);

    fireEvent.click(await sw('Récords'));
    dialog = await screen.findByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Sí, compartir' }));
    await waitFor(async () => expect(((await sw('Récords')) as HTMLInputElement).checked).toBe(true));
    expect(await mine(api)).toMatchObject({ records: true, consistency: false });
    expect(screen.getByText('Beto ve el cambio en su próxima consulta (hasta 60 segundos).')).toBeTruthy();

    // Retirar no pide confirmar de nuevo.
    fireEvent.click(await sw('Récords'));
    expect(await screen.findByText('Dejaste de compartir Récords con Beto. Desde ahora no la ve.')).toBeTruthy();
    expect((await mine(api))?.records).toBe(false);
  });

  it('guarda sobre el estado vigente: no reactiva lo retirado desde otro dispositivo', async () => {
    const { mock, api, id } = await connected();
    await api.connections.putSharing(id, { records: true, consistency: false, hiddenExerciseIds: [] });
    await renderApp(`/amigos/${id}`, mock.fetch);
    await sw('Récords');
    await api.connections.putSharing(id, { records: false, consistency: false, hiddenExerciseIds: [] });
    fireEvent.click(await sw('Constancia'));
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Sí, compartir' }));
    await waitFor(async () => expect(await mine(api)).toMatchObject({ records: false, consistency: true }));
  });

  it('si no se puede guardar lo dice y el interruptor no cambia', async () => {
    const { mock, id } = await connected();
    const failing: typeof fetch = (input, init) => (init?.method === 'PUT' ? Promise.reject(new TypeError('x')) : mock.fetch(input, init));
    await renderApp(`/amigos/${id}`, failing);
    fireEvent.click(await sw('Constancia'));
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Sí, compartir' }));
    expect(await screen.findByText('No se pudo guardar el cambio')).toBeTruthy();
    expect(((await sw('Constancia')) as HTMLInputElement).checked).toBe(false);
  });

  it('oculta un ejercicio del catálogo y lo vuelve a mostrar', async () => {
    const { mock, api, id } = await connected();
    await renderApp(`/amigos/${id}`, mock.fetch);
    fireEvent.click(await screen.findByRole('button', { name: 'Ocultar un ejercicio' }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(await within(dialog).findByRole('button', { name: new RegExp(BENCH.name) }));
    const hidden = (await sw(BENCH.name)) as HTMLInputElement;
    expect(hidden.checked).toBe(true);
    expect((await mine(api))?.hiddenExerciseIds).toEqual([BENCH.id]);
    fireEvent.click(hidden);
    await waitFor(async () => expect((await mine(api))?.hiddenExerciseIds).toEqual([]));
  });

  it('«dejar de compartir todo» apaga ambas categorías y mantiene la conexión', async () => {
    const { mock, api, id } = await connected();
    await api.connections.putSharing(id, { records: true, consistency: true, hiddenExerciseIds: [] });
    await renderApp(`/amigos/${id}`, mock.fetch);
    fireEvent.click(await screen.findByRole('button', { name: 'Dejar de compartir o eliminar la conexión' }));
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Dejar de compartir todo' }));
    await waitFor(async () => expect(await mine(api)).toMatchObject({ records: false, consistency: false }));
  });

  it('terminar la conexión pide confirmar y vuelve a la lista', async () => {
    const { mock, api, id } = await connected();
    const { router } = await renderApp(`/amigos/${id}`, mock.fetch);
    fireEvent.click(await screen.findByRole('button', { name: 'Dejar de compartir o eliminar la conexión' }));
    let dialog = await screen.findByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Terminar conexión' }));
    dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/«Dueña dejó de compartir»/)).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Terminar' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/amigos'));
    expect((await api.connections.list()).connections).toEqual([]);
  });

  it('una conexión que ya no existe lo dice', async () => {
    const { mock } = await world();
    await renderApp(`/amigos/${crypto.randomUUID()}`, mock.fetch);
    expect(await screen.findByText('No encontramos esa conexión. Vuelve a Amigos y revisa.')).toBeTruthy();
  });

  it('sin conexión no deja cambiar lo compartido', async () => {
    const { mock, id } = await connected();
    await renderApp(`/amigos/${id}`, mock.fetch);
    await sw('Récords');
    goOffline();
    expect(await screen.findByText(/Sin conexión: no puedes cambiar lo que compartes/)).toBeTruthy();
    const records = screen.getByRole('switch', { name: /^Récords/ });
    expect(records.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(records);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByRole('link', { name: 'Comparar con Beto' })).toBeNull();
  });
});

describe('Comparar (CA-52, CA-53, CA-56, CA-57)', () => {
  it('muestra lado a lado los récords en mi unidad y la constancia de 4 semanas', async () => {
    const { mock, api, id } = await connected({ records: true, consistency: true });
    await logBench(api, 60, 'kg', 8);
    await as(api, 'beto');
    await logBench(api, 220.5, 'lb', 3);
    await as(api, 'dueno');
    await renderApp(`/amigos/${id}/comparar`, mock.fetch);
    expect(await screen.findByRole('heading', { level: 1, name: 'Tú y Beto' })).toBeTruthy();
    const table = await screen.findByRole('table', { name: BENCH.name });
    const best = within(table).getByRole('row', { name: /Mayor peso/ });
    expect(best.textContent).toContain('60 kg × 8');
    expect(best.textContent).toContain('100,02 kg × 3');
    const weeks = await screen.findByRole('list', { name: 'Sesiones por semana, últimas 4 semanas' });
    expect(within(weeks).getAllByRole('listitem')).toHaveLength(4);
    expect(weeks.textContent).toContain('Tú: 1');
    expect(weeks.textContent).toContain('Beto: 1');
    expect(document.body.textContent).not.toContain('nota secreta');
  });

  it('ejercicio oculto o nunca registrado se ven igual', async () => {
    const { mock, api, id } = await connected({ records: true });
    await logBench(api, 60, 'kg', 8);
    await renderApp(`/amigos/${id}/comparar`, mock.fetch);
    const never = (await screen.findByRole('table', { name: BENCH.name })).textContent;
    cleanup();
    await as(api, 'beto');
    await logBench(api, 100, 'kg', 3);
    await api.connections.putSharing(id, { records: true, consistency: false, hiddenExerciseIds: [BENCH.id] });
    await as(api, 'dueno');
    await renderApp(`/amigos/${id}/comparar`, mock.fetch);
    expect((await screen.findByRole('table', { name: BENCH.name })).textContent).toBe(never);
    expect(screen.getByText('Aún no hay datos de este ejercicio para comparar.')).toBeTruthy();
  });

  it('sin permiso lo dice y no pinta columna de récords ajenos', async () => {
    const { mock, api, id } = await connected();
    await logBench(api, 60, 'kg', 8);
    await renderApp(`/amigos/${id}/comparar`, mock.fetch);
    expect(await screen.findByText('Beto no comparte sus récords contigo.')).toBeTruthy();
    expect(await screen.findByText('Beto no comparte su constancia contigo.')).toBeTruthy();
    expect(screen.queryByRole('columnheader', { name: 'Beto' })).toBeNull();
  });

  it('si la otra persona revoca, la consulta siguiente dice que dejó de compartir', async () => {
    const { mock, api, id } = await connected({ records: true });
    await logBench(api, 60, 'kg', 8);
    await renderApp(`/amigos/${id}/comparar`, mock.fetch);
    await screen.findByRole('table', { name: BENCH.name });
    await as(api, 'beto');
    await api.connections.remove(id);
    await as(api, 'dueno');
    fireEvent.click(screen.getByRole('button', { name: 'Actualizar comparación' }));
    expect(await screen.findByRole('heading', { name: 'Beto dejó de compartir' })).toBeTruthy();
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('sin conexión lo avisa, quita lo ajeno y no deja nada en el dispositivo', async () => {
    const { mock, api, id } = await connected({ records: true, consistency: true });
    await as(api, 'beto');
    await logBench(api, 137.25, 'kg', 3);
    await as(api, 'dueno');
    await renderApp(`/amigos/${id}/comparar`, mock.fetch);
    fireEvent.click(await screen.findByRole('button', { name: 'Elegir ejercicio' }));
    fireEvent.click(await within(await screen.findByRole('dialog')).findByRole('button', { name: new RegExp(BENCH.name) }));
    await waitFor(() => expect(document.body.textContent).toContain('137,25 kg × 3'));
    const dump = await dumpIndexedDb();
    expect(dump).toContain('Press de banca');
    expect(dump).not.toContain('Beto');
    // Con decimales: "137" a secas aparece por azar en un UUID o una hora.
    expect(dump).not.toContain('137.25');
    goOffline();
    expect(await screen.findByText(/Comparar necesita conexión/)).toBeTruthy();
    expect(document.body.textContent).not.toContain('137,25 kg');
  });
  it('con mi unidad en libras, lo de la otra persona también llega en libras', async () => {
    const { mock, api, id, userId } = await connected({ records: true });
    const at = new Date().toISOString();
    await api.sync.push({
      mutations: [{ mutationId: crypto.randomUUID(), entity: 'userSettings', op: 'upsert', id: userId, clientUpdatedAt: at, data: { weightUnit: 'lb', theme: 'dark', equipment: [], myGymEnabled: false } }],
    } as never);
    await as(api, 'beto');
    await logBench(api, 100, 'kg', 3);
    await as(api, 'dueno');
    await renderApp(`/amigos/${id}/comparar`, mock.fetch);
    fireEvent.click(await screen.findByRole('button', { name: 'Elegir ejercicio' }));
    fireEvent.click(await within(await screen.findByRole('dialog')).findByRole('button', { name: new RegExp(BENCH.name) }));
    await waitFor(() => expect(screen.getByRole('row', { name: /Mayor peso/ }).textContent).toContain('220,5 lb × 3'));
    expect(screen.getByRole('table').textContent).not.toContain('kg');
  });

  it('si la otra persona retira «récords», al actualizar ya no se ve su marca y la constancia sigue', async () => {
    const { mock, api, id } = await connected({ records: true, consistency: true });
    await logBench(api, 60, 'kg', 8);
    await as(api, 'beto');
    await logBench(api, 137.25, 'kg', 3);
    await as(api, 'dueno');
    await renderApp(`/amigos/${id}/comparar`, mock.fetch);
    await waitFor(() => expect(document.body.textContent).toContain('137,25 kg × 3'));
    await as(api, 'beto');
    await api.connections.putSharing(id, { records: false, consistency: true, hiddenExerciseIds: [] });
    await as(api, 'dueno');
    fireEvent.click(screen.getByRole('button', { name: 'Actualizar comparación' }));
    expect(await screen.findByText('Beto no comparte sus récords contigo.')).toBeTruthy();
    expect(document.body.textContent).not.toContain('137,25');
    expect(screen.getByRole('list', { name: 'Sesiones por semana, últimas 4 semanas' }).textContent).toContain('Beto: 1');
  });

  it('abierta sin conexión no consulta nada ajeno; al volver la red pide datos frescos', async () => {
    const { mock, api, id } = await connected({ records: true });
    await logBench(api, 60, 'kg', 8);
    const asked: string[] = [];
    const spy: typeof fetch = (input, init) => {
      asked.push(String(input));
      return mock.fetch(input, init);
    };
    Object.defineProperty(navigator, 'onLine', { value: false, configurable: true });
    await renderApp(`/amigos/${id}/comparar`, spy);
    expect(await screen.findByText(/Comparar necesita conexión/)).toBeTruthy();
    expect(asked.filter((url) => /\/(compare|connections)/.test(url))).toEqual([]);
    expect(document.body.textContent).not.toContain('Beto');

    Object.defineProperty(navigator, 'onLine', { value: true, configurable: true });
    window.dispatchEvent(new Event('online'));
    expect(await screen.findByRole('heading', { level: 1, name: 'Tú y Beto' })).toBeTruthy();
    expect(asked.some((url) => url.includes(`/compare/${id}/consistency`))).toBe(true);

    goOffline();
    await screen.findByText(/Comparar necesita conexión/);
    await as(api, 'beto');
    await api.connections.remove(id);
    await as(api, 'dueno');
    Object.defineProperty(navigator, 'onLine', { value: true, configurable: true });
    window.dispatchEvent(new Event('online'));
    expect(await screen.findByRole('heading', { name: 'Beto dejó de compartir' })).toBeTruthy();
    expect(screen.queryByRole('table')).toBeNull();
  });
});

describe('Registro de compartición (CA-59)', () => {
  it('lista qué compartí, con quién y cuándo', async () => {
    const { mock, api, id } = await connected();
    await api.connections.putSharing(id, { records: true, consistency: false, hiddenExerciseIds: [BENCH.id] });
    await renderApp('/amigos/registro', mock.fetch);
    const list = await screen.findByRole('list', { name: 'Registro de compartición' });
    expect(within(list).getByText('Empezaste a compartir Récords con Beto')).toBeTruthy();
    expect(await within(list).findByText(`Ocultaste ${BENCH.name} a Beto`)).toBeTruthy();
  });
});

it('la versión del texto de consentimiento es la del documento de legal', () => {
  expect(consentDoc).toContain(`Versión de todos: \`${SHARING_CONSENT_VERSION}\``);
});

async function dumpIndexedDb(): Promise<string> {
  const out: unknown[] = [];
  for (const { name } of await indexedDB.databases()) {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(name!);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    for (const store of Array.from(db.objectStoreNames)) {
      out.push(
        await new Promise((resolve, reject) => {
          const request = db.transaction(store).objectStore(store).getAll();
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        }),
      );
    }
    db.close();
  }
  return JSON.stringify(out);
}

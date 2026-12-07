import 'fake-indexeddb/auto';
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { clearMeta } from '../../local-db/meta.ts';
import { renderApp } from '../../test/render.tsx';
import { resetCatalogDb, seedOwner } from '../../test/seed.ts';

beforeEach(async () => {
  await clearMeta();
  await resetCatalogDb();
});
afterEach(() => {
  cleanup();
  Object.defineProperty(navigator, 'onLine', { value: true, configurable: true });
  Reflect.deleteProperty(window, 'matchMedia');
});

const rows = () => screen.getAllByRole('listitem').filter((li) => li.classList.contains('device-card'));

describe('Mis dispositivos (CA-70, CA-71, RD-02)', () => {
  it('muestra este dispositivo con su tipo, sistema, modo y cuántos cambios tiene por enviar', async () => {
    const { mock } = await seedOwner();
    await renderApp('/cuenta/dispositivos', mock.fetch);
    const card = await screen.findByRole('listitem', { name: /Android/ });
    expect(within(card).getByText('Este dispositivo')).toBeTruthy();
    expect(within(card).getByText(/Teléfono · Android/)).toBeTruthy();
    expect(within(card).getByText('En el navegador')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1, name: 'Mis dispositivos' })).toBeTruthy();
  });

  it('distingue un iPhone de un Android y muestra la app instalada', async () => {
    const { mock, api } = await seedOwner();
    await api.auth.login({ username: 'dueno', password: 'clave-larga-1', device: { formFactor: 'phone', os: 'ios', osMajor: 18, appMode: 'installed_pwa', name: 'iPhone' } });
    // Este equipo es la app instalada: el modo detectado coincide con el guardado.
    window.matchMedia = ((query: string) => ({ matches: query.includes('standalone'), media: query, addEventListener: () => undefined, removeEventListener: () => undefined })) as unknown as typeof window.matchMedia;
    await renderApp('/cuenta/dispositivos', mock.fetch);
    const cards = await screen.findAllByRole('listitem', { name: /iPhone|Android/ });
    expect(cards).toHaveLength(2);
    const [iphone] = cards.filter((c) => c.textContent?.includes('iOS 18'));
    expect(within(iphone!).getByText('App instalada')).toBeTruthy();
    expect(within(iphone!).getByText('Este dispositivo')).toBeTruthy();
    const android = cards.find((c) => c.textContent?.includes('Android'));
    expect(within(android!).queryByText('Este dispositivo')).toBeNull();
    expect(within(android!).getByText('Sin sesión activa')).toBeTruthy();
  });

  it('cambiar nombre y tipo se guarda en el servidor y queda corregido', async () => {
    const { mock, api } = await seedOwner();
    await renderApp('/cuenta/dispositivos', mock.fetch);
    fireEvent.click(await screen.findByRole('button', { name: 'Cambiar nombre' }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Nombre'), { target: { value: 'Mi Pixel' } });
    fireEvent.change(within(dialog).getByLabelText('Tipo'), { target: { value: 'tablet' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Guardar' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(await screen.findByText('Mi Pixel')).toBeTruthy();
    expect(await api.devices.list()).toMatchObject([{ name: 'Mi Pixel', formFactor: 'tablet', userCorrected: true }]);
  });

  it('un nombre vacío se marca en el campo y no se envía', async () => {
    const { mock, api } = await seedOwner();
    await renderApp('/cuenta/dispositivos', mock.fetch);
    fireEvent.click(await screen.findByRole('button', { name: 'Cambiar nombre' }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Nombre'), { target: { value: '   ' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Guardar' }));
    expect(await within(dialog).findByText('Escribe un nombre (hasta 40 caracteres).')).toBeTruthy();
    expect((await api.devices.list())[0]?.userCorrected).toBe(false);
  });

  it('quitar otro dispositivo pide confirmación; el actual no tiene botón de quitar', async () => {
    const { mock, api } = await seedOwner();
    await api.auth.login({ username: 'dueno', password: 'clave-larga-1', device: { formFactor: 'phone', os: 'ios', appMode: 'browser' } });
    await renderApp('/cuenta/dispositivos', mock.fetch);
    await screen.findAllByRole('listitem', { name: /iPhone|Android/ });
    expect(screen.getAllByRole('button', { name: 'Quitar' })).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Quitar' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/Lo que tenga sin sincronizar se queda en ese equipo/)).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Quitar dispositivo' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(rows()).toHaveLength(1));
    expect(await api.devices.list()).toHaveLength(1);
  });

  it('avisa los dispositivos con más de 7 días sin sincronizar y cambios pendientes', async () => {
    const { mock, api } = await seedOwner();
    await api.sync.pull({ cursor: 0, pending: 3 });
    const stale = { ...(await api.devices.list())[0]!, lastPullAt: '2026-11-01T10:00:00.000Z', lastPushAt: '2026-11-01T10:00:00.000Z' };
    const patched: typeof fetch = async (input, init) => {
      const res = await mock.fetch(input, init);
      return String(input).endsWith('/devices') && (init?.method ?? 'GET') === 'GET' ? new Response(JSON.stringify([stale]), { status: 200, headers: { 'Content-Type': 'application/json' } }) : res;
    };
    await renderApp('/cuenta/dispositivos', patched);
    expect(await screen.findByText('Hace más de 7 días que no sincroniza. Ábrela con señal para enviar sus 3 cambios.')).toBeTruthy();
  });

  it('sin conexión muestra solo este dispositivo, con el aviso', async () => {
    const { mock } = await seedOwner();
    await renderApp('/', mock.fetch);
    await screen.findByRole('heading', { level: 1, name: 'Hola, Dueña' });
    cleanup();
    Object.defineProperty(navigator, 'onLine', { value: false, configurable: true });
    await renderApp('/cuenta/dispositivos', mock.fetch);
    expect(await screen.findByText('Sin conexión: ves solo lo que sabe este teléfono.')).toBeTruthy();
    await waitFor(() => expect(rows()).toHaveLength(1));
    expect(within(rows()[0]!).getByText('Este dispositivo')).toBeTruthy();
  });

  it('si la lista falla muestra el error, este dispositivo y Reintentar', async () => {
    const { mock } = await seedOwner();
    let fail = true;
    const flaky: typeof fetch = async (input, init) =>
      fail && String(input).endsWith('/devices') ? new Response(JSON.stringify({ error: { code: 'INTERNAL', message: 'x' } }), { status: 500, headers: { 'Content-Type': 'application/json' } }) : mock.fetch(input, init);
    await renderApp('/cuenta/dispositivos', flaky);
    expect(await screen.findByText('No se pudo traer la lista. Ves este teléfono.')).toBeTruthy();
    fail = false;
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    await waitFor(() => expect(screen.queryByText('No se pudo traer la lista. Ves este teléfono.')).toBeNull());
    expect(await screen.findByText('En el navegador')).toBeTruthy();
  });

  it('si la app está instalada, actualiza solo el modo del dispositivo (appMode), sin marcarlo corregido', async () => {
    const { mock, api } = await seedOwner();
    window.matchMedia = ((query: string) => ({ matches: query.includes('standalone'), media: query, addEventListener: () => undefined, removeEventListener: () => undefined })) as unknown as typeof window.matchMedia;
    await renderApp('/cuenta/dispositivos', mock.fetch);
    expect(await screen.findByText('App instalada')).toBeTruthy();
    expect(await api.devices.list()).toMatchObject([{ appMode: 'installed_pwa', userCorrected: false }]);
  });
});

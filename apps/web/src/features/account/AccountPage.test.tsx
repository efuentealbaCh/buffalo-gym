import 'fake-indexeddb/auto';
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { savePref } from '../user-data/settings.ts';
import { clearMeta } from '../../local-db/meta.ts';
import { openUserDb, userDbName } from '../../local-db/user-db.ts';
import { defaultWriteDeps } from '../../local-db/writes.ts';
import { renderApp } from '../../test/render.tsx';
import { resetCatalogDb, seedOwner, withoutSync } from '../../test/seed.ts';

const LEGAL = { acceptTerms: true, acceptPrivacy: true, adult: true, termsVersion: '1.0-borrador', privacyVersion: '1.0-borrador' } as const;
const offline = () => Object.defineProperty(navigator, 'onLine', { value: false, configurable: true });

beforeEach(async () => {
  await clearMeta();
  await resetCatalogDb();
  localStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  Object.defineProperty(navigator, 'onLine', { value: true, configurable: true });
});

async function dbNames() {
  return (await indexedDB.databases()).map((d) => d.name);
}

async function addPending(userId: string) {
  await savePref(openUserDb(userId), defaultWriteDeps, { id: '00000000-0000-4000-8000-000000000050', source: 'catalog' }, { favorite: true });
}

describe('Cuenta y ajustes', () => {
  it('antes del primer pull exitoso no deja cambiar tema ni unidad, y lo explica (B1)', async () => {
    const { mock, userId } = await seedOwner({ synced: false });
    await renderApp('/cuenta', withoutSync(mock.fetch));
    const kg = await screen.findByRole('radio', { name: 'kg' });
    expect((kg as HTMLInputElement).disabled).toBe(true);
    expect((screen.getByRole('radio', { name: 'Claro' }) as HTMLInputElement).disabled).toBe(true);
    expect(screen.getAllByText(/cuando termine la primera sincronización/u).length).toBeGreaterThan(0);
    expect(await openUserDb(userId).outbox.count()).toBe(0);
  });

  it('ofrece mi gimnasio, instalar, dispositivos, exportar, cerrar sesión y borrar la cuenta', async () => {
    const { mock } = await seedOwner();
    await renderApp('/cuenta', mock.fetch);
    expect((await screen.findByRole('link', { name: /Mi gimnasio/ })).getAttribute('href')).toBe('/ejercicios?gym=1');
    expect(screen.getByRole('link', { name: /Instalar la app/ }).getAttribute('href')).toBe('/instalar');
    expect(screen.getByRole('link', { name: /Mis dispositivos/ }).getAttribute('href')).toBe('/cuenta/dispositivos');
    expect(screen.getByRole('button', { name: /Exportar mis datos/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Cerrar sesión/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Borrar mi cuenta/ })).toBeTruthy();
  });
});

describe('exportar mis datos (CA-36)', () => {
  function captureDownloads() {
    const files: { name: string; blob: Blob }[] = [];
    let last: Blob | null = null;
    URL.createObjectURL = vi.fn((blob: Blob) => ((last = blob), 'blob:test'));
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      files.push({ name: this.download, blob: last as Blob });
    });
    return files;
  }

  it('descarga el JSON y el CSV generados en el teléfono', async () => {
    const files = captureDownloads();
    const { mock } = await seedOwner();
    await renderApp('/cuenta', mock.fetch);
    fireEvent.click(await screen.findByRole('button', { name: /Exportar mis datos/ }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Descargar JSON' }));
    await waitFor(() => expect(files).toHaveLength(1));
    expect(files[0]?.name).toMatch(/^buffalo-gym-\d{4}-\d{2}-\d{2}\.json$/);
    const data = JSON.parse(await files[0]!.blob.text());
    expect(data.user.username).toBe('dueno');
    expect(data.notIncluded).toEqual([]);
    await within(dialog).findByText('Archivo listo.');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Descargar CSV de series' }));
    await waitFor(() => expect(files).toHaveLength(2));
    expect(files[1]?.name).toMatch(/^buffalo-gym-series-.*\.csv$/);
    expect((await files[1]!.blob.text()).startsWith('fecha,sesion,ejercicio')).toBe(true);
  });

  it('avisa si hay cambios sin sincronizar y, sin conexión, qué no incluye el archivo', async () => {
    const files = captureDownloads();
    const { mock, userId } = await seedOwner();
    await renderApp('/cuenta', mock.fetch);
    await screen.findByText('Sincronizado');
    offline();
    await addPending(userId);
    fireEvent.click(await screen.findByRole('button', { name: /Exportar mis datos/ }));
    const dialog = await screen.findByRole('dialog');
    expect(await within(dialog).findByText(/Tienes 1 cambio sin sincronizar/)).toBeTruthy();
    expect(within(dialog).getByText(/Sin conexión: el archivo no incluye el registro de lo que compartiste ni tus dispositivos/)).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Descargar JSON' }));
    await waitFor(() => expect(files).toHaveLength(1));
    const data = JSON.parse(await files[0]!.blob.text());
    expect(data.notIncluded).toEqual(['sharingLog', 'devices']);
    expect(data.pendingChanges).toBe(1);
  });
});

describe('borrar mi cuenta (CA-37, AQ-25)', () => {
  async function open(mock: { fetch: typeof fetch }) {
    await renderApp('/cuenta', mock.fetch);
    fireEvent.click(await screen.findByRole('button', { name: /Borrar mi cuenta/ }));
    return screen.findByRole('dialog');
  }

  it('el botón se activa solo cuando el usuario coincide; una contraseña mala se marca en la hoja y no borra nada', async () => {
    const { mock, api } = await seedOwner();
    const dialog = await open(mock);
    const cta = within(dialog).getByRole('button', { name: 'Borrar para siempre' });
    expect(cta.getAttribute('aria-disabled')).toBe('true');
    fireEvent.change(within(dialog).getByLabelText('Escribe tu usuario para confirmar'), { target: { value: 'dueno' } });
    fireEvent.change(within(dialog).getByLabelText('Contraseña'), { target: { value: 'mala-clave-1' } });
    expect(cta.getAttribute('aria-disabled')).toBeNull();
    fireEvent.click(cta);
    expect(await within(dialog).findByText('La contraseña no es correcta.')).toBeTruthy();
    expect((await api.me.get()).user.username).toBe('dueno');
  });

  it('con la contraseña correcta borra la cuenta, la base local y vuelve a Ingresar', async () => {
    const { mock, userId } = await seedOwner();
    const db = openUserDb(userId);
    await db.routines.toArray();
    const dialog = await open(mock);
    fireEvent.change(within(dialog).getByLabelText('Escribe tu usuario para confirmar'), { target: { value: 'DUENO' } });
    fireEvent.change(within(dialog).getByLabelText('Contraseña'), { target: { value: 'clave-larga-1' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Borrar para siempre' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Ingresar' })).toBeTruthy();
    await waitFor(async () => expect(await dbNames()).not.toContain(userDbName(userId)));
    const status = await (await mock.fetch('/api/auth/status')).json();
    expect(status.setupRequired).toBe(true);
  });

  it('el dueño con otras cuentas recibe el aviso para traspasar el rol, con el enlace', async () => {
    const { mock, api } = await seedOwner();
    const { code } = await api.invitations.create();
    await api.auth.logout();
    await api.auth.register({ invitationCode: code, username: 'ana', displayName: 'Ana', password: 'clave-larga-2', legal: LEGAL, device: { formFactor: 'phone', os: 'android', appMode: 'browser' } });
    await api.auth.logout();
    await api.auth.login({ username: 'dueno', password: 'clave-larga-1', device: { formFactor: 'phone', os: 'android', appMode: 'browser' } });
    const dialog = await open(mock);
    fireEvent.change(within(dialog).getByLabelText('Escribe tu usuario para confirmar'), { target: { value: 'dueno' } });
    fireEvent.change(within(dialog).getByLabelText('Contraseña'), { target: { value: 'clave-larga-1' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Borrar para siempre' }));
    expect((await within(dialog).findByRole('alert')).textContent).toContain('Antes de borrar la tuya, traspasa el rol de dueño.');
    expect(within(dialog).getByRole('link', { name: 'Traspasar el rol de dueño' }).getAttribute('href')).toBe('/admin');
  });

  it('sin conexión la fila queda aria-disabled con el motivo y no abre nada', async () => {
    const { mock } = await seedOwner();
    await renderApp('/', mock.fetch);
    await screen.findByRole('heading', { level: 1, name: 'Hola, Dueña' });
    cleanup();
    offline();
    await renderApp('/cuenta', mock.fetch);
    const row = await screen.findByRole('button', { name: /Borrar mi cuenta/ });
    expect(row.getAttribute('aria-disabled')).toBe('true');
    expect(screen.getByText('Borrar la cuenta requiere conexión.')).toBeTruthy();
    fireEvent.click(row);
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('cerrar sesión (CA-29)', () => {
  it('sin pendientes pide confirmar, cierra, borra la base local y vuelve a Ingresar', async () => {
    const { mock, userId } = await seedOwner();
    await openUserDb(userId).routines.toArray();
    await renderApp('/cuenta', mock.fetch);
    fireEvent.click(await screen.findByRole('button', { name: /Cerrar sesión/ }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cerrar sesión' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Ingresar' })).toBeTruthy();
    await waitFor(async () => expect(await dbNames()).not.toContain(userDbName(userId)));
  });

  it('con cambios sin enviar avisa cuántos y ofrece esperar o descartarlos', async () => {
    const { mock, userId } = await seedOwner();
    await renderApp('/cuenta', mock.fetch);
    // Se espera a que termine el primer ciclo: así lo que se escribe después se queda en el outbox.
    await screen.findByText('Sincronizado');
    offline();
    await addPending(userId);
    fireEvent.click(screen.getByRole('button', { name: /Cerrar sesión/ }));
    const dialog = await screen.findByRole('dialog');
    expect(await within(dialog).findByText('Tienes cambios sin enviar')).toBeTruthy();
    expect(within(dialog).getByText('1 cambio no se ha sincronizado. Si cierras sesión ahora, se perderán.')).toBeTruthy();
    expect(within(dialog).getByRole('button', { name: 'Esperar y sincronizar' })).toBeTruthy();
    expect(within(dialog).getByRole('button', { name: 'Cerrar sesión y descartar 1 cambio' })).toBeTruthy();
  });

  it('«Esperar y sincronizar» envía lo pendiente y deja el cierre normal', async () => {
    const { mock, api, userId } = await seedOwner();
    await renderApp('/cuenta', mock.fetch);
    // Se espera a que termine el primer ciclo: así lo que se escribe después se queda en el outbox.
    await screen.findByText('Sincronizado');
    offline();
    await addPending(userId);
    fireEvent.click(screen.getByRole('button', { name: /Cerrar sesión/ }));
    const dialog = await screen.findByRole('dialog');
    await within(dialog).findByText('Tienes cambios sin enviar');
    Object.defineProperty(navigator, 'onLine', { value: true, configurable: true });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Esperar y sincronizar' }));
    await waitFor(() => expect(within(dialog).queryByText('Tienes cambios sin enviar')).toBeNull(), { timeout: 5000 });
    expect((await api.sync.pull({ cursor: 0 })).changes.some((c) => c.entity === 'exercisePref')).toBe(true);
    expect(within(dialog).getByText('Tus datos quedan guardados y los verás al volver a ingresar.')).toBeTruthy();
  });

  it('descartar cierra la sesión aunque haya pendientes', async () => {
    const { mock, userId } = await seedOwner();
    await renderApp('/cuenta', mock.fetch);
    // Se espera a que termine el primer ciclo: así lo que se escribe después se queda en el outbox.
    await screen.findByText('Sincronizado');
    offline();
    await addPending(userId);
    // La API simulada no es consciente de la red aquí: el cierre de sesión llega al servidor.
    fireEvent.click(screen.getByRole('button', { name: /Cerrar sesión/ }));
    const dialog = await screen.findByRole('dialog');
    Object.defineProperty(navigator, 'onLine', { value: true, configurable: true });
    await within(dialog).findByText('Tienes cambios sin enviar');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cerrar sesión y descartar 1 cambio' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Ingresar' })).toBeTruthy();
  });

  it('si no se puede cerrar la sesión en el servidor, lo dice y no borra nada', async () => {
    const { mock, userId } = await seedOwner();
    await openUserDb(userId).routines.toArray();
    const down: typeof fetch = async (input, init) => {
      if (String(input).endsWith('/auth/logout')) throw new TypeError('offline');
      return mock.fetch(input, init);
    };
    await renderApp('/cuenta', down);
    fireEvent.click(await screen.findByRole('button', { name: /Cerrar sesión/ }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cerrar sesión' }));
    expect(await within(dialog).findByText('Cerrar sesión necesita conexión. Tus datos siguen en este teléfono.')).toBeTruthy();
    expect(await dbNames()).toContain(userDbName(userId));
  });
});

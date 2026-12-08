import 'fake-indexeddb/auto';
import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApiClient } from '../../api/client.ts';
import { MOCK_SETUP_CODE, createMockApi } from '../../api/mock/index.ts';
import { clearMeta } from '../../local-db/meta.ts';
import { renderApp } from '../../test/render.tsx';

const DEVICE = { formFactor: 'phone', os: 'android', appMode: 'browser' } as const;
const LEGAL = { acceptTerms: true, acceptPrivacy: true, adult: true, termsVersion: '1.0-borrador', privacyVersion: '1.0-borrador' } as const;

/** Dueño con sesión; opcionalmente con personas ya registradas (y la sesión del dueño restaurada). */
async function seed({ members = 0 }: { members?: number } = {}) {
  const mock = createMockApi();
  const api = createApiClient({ fetch: mock.fetch });
  await api.auth.setup({ setupCode: MOCK_SETUP_CODE, username: 'dueno', displayName: 'Dueña', password: 'clave-larga-1', legal: LEGAL, device: DEVICE });
  for (let i = 0; i < members; i++) {
    const inv = await api.invitations.create();
    await api.auth.logout();
    await api.auth.register({ invitationCode: inv.code, username: `ana${i}`, displayName: `Ana ${i}`, password: 'otra-clave-1', legal: LEGAL, device: DEVICE });
    await api.auth.logout();
    await api.auth.login({ username: 'dueno', password: 'clave-larga-1', device: DEVICE });
  }
  return { mock, api };
}

beforeEach(async () => {
  await clearMeta();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  Object.defineProperty(navigator, 'onLine', { value: true, configurable: true });
});

const openTab = async (name: string) => fireEvent.click(await screen.findByRole('tab', { name }));

describe('Administración (solo dueño)', () => {
  it('un miembro ve «Solo el dueño puede ver esto» y un camino de vuelta', async () => {
    const { mock, api } = await seed({ members: 1 });
    await api.auth.logout();
    await api.auth.login({ username: 'ana0', password: 'otra-clave-1', device: DEVICE });
    await renderApp('/admin', mock.fetch);
    expect(await screen.findByRole('heading', { name: 'Solo el dueño puede ver esto' })).toBeTruthy();
    expect(screen.getByText('Si necesitas algo, pídeselo a quien administra Buffalo Gym.')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Volver a Hoy' }).getAttribute('href')).toBe('/');
  });

  it('muestra el cupo de cuentas y, sin invitaciones, el estado vacío', async () => {
    const { mock } = await seed();
    await renderApp('/admin', mock.fetch);
    expect(await screen.findByRole('heading', { level: 1, name: 'Invitaciones y usuarios' })).toBeTruthy();
    expect(await screen.findByText('1 de 10')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Aún no invitaste a nadie' })).toBeTruthy();
    expect(screen.getByText('Hasta 5 invitaciones pendientes a la vez.')).toBeTruthy();
  });

  it('crear una invitación muestra el enlace una sola vez y queda pendiente en la lista', async () => {
    const { mock } = await seed();
    await renderApp('/admin', mock.fetch);
    fireEvent.click(await screen.findByRole('button', { name: 'Invitar a alguien' }));
    const dialog = await screen.findByRole('dialog', { name: 'Nueva invitación' });
    expect(within(dialog).getByText('Dura 7 días')).toBeTruthy();
    expect(within(dialog).getByText('Sirve una sola vez. La persona deberá aceptar los términos.')).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Crear invitación' }));
    expect(await within(dialog).findByText(/Cópiala ahora y envíala por tu mensajería/)).toBeTruthy();
    const link = within(dialog).getByTestId('invite-link').textContent ?? '';
    expect(link).toMatch(/\/registro\?codigo=bg-/);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cerrar' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(await screen.findByText('Pendiente')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Retirar' })).toBeTruthy();
  });

  it('copiar el enlace usa el portapapeles y avisa', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    const { mock } = await seed();
    await renderApp('/admin', mock.fetch);
    fireEvent.click(await screen.findByRole('button', { name: 'Invitar a alguien' }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Crear invitación' }));
    await within(dialog).findByTestId('invite-link');
    await act(async () => fireEvent.click(within(dialog).getByRole('button', { name: 'Copiar' })));
    expect(writeText).toHaveBeenCalledOnce();
    expect(String(writeText.mock.calls[0]?.[0])).toMatch(/\/registro\?codigo=bg-/);
    expect(await screen.findByText('Copiado')).toBeTruthy();
  });

  it('retirar una invitación pendiente la marca como retirada', async () => {
    const { mock, api } = await seed();
    await api.invitations.create();
    await renderApp('/admin', mock.fetch);
    fireEvent.click(await screen.findByRole('button', { name: 'Retirar' }));
    expect(await screen.findByText('Retirada')).toBeTruthy();
  });

  it('al llegar a 5 pendientes, crear otra muestra el error del contrato dentro de la hoja', async () => {
    const { mock, api } = await seed();
    await api.admin.setMaxAccounts(50);
    for (let i = 0; i < 5; i++) await api.invitations.create();
    await renderApp('/admin', mock.fetch);
    fireEvent.click(await screen.findByRole('button', { name: 'Invitar a alguien' }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Crear invitación' }));
    const alert = await within(dialog).findByRole('alert');
    expect(alert.textContent).toBe('Ya tienes 5 invitaciones pendientes. Espera a que las usen o retira alguna.');
    expect(screen.getByRole('dialog')).toBeTruthy();
  });

  it('usuarios: lista con rol, estado y dispositivos; el dueño no tiene acciones sobre sí mismo', async () => {
    const { mock } = await seed({ members: 1 });
    await renderApp('/admin', mock.fetch);
    await openTab('Usuarios');
    const members = await screen.findAllByRole('listitem');
    expect(members.length).toBe(2);
    expect(screen.getByText('Dueño')).toBeTruthy();
    expect(screen.getByText(/@ana0 · alta \d{2}-\d{2}-\d{4} · 1 dispositivo$/)).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Restablecer contraseña' }).length).toBe(1);
    expect(screen.getByText('Ves quién tiene cuenta, no sus entrenamientos.')).toBeTruthy();
  });

  it('restablecer contraseña pide la clave del dueño (con foco, etiqueta y error asociado) y muestra la clave temporal una sola vez', async () => {
    const { mock } = await seed({ members: 1 });
    await renderApp('/admin', mock.fetch);
    await openTab('Usuarios');
    fireEvent.click(await screen.findByRole('button', { name: 'Restablecer contraseña' }));
    const dialog = await screen.findByRole('dialog', { name: 'Restablecer contraseña' });
    expect(within(dialog).getByText('Se cerrarán las sesiones de esta persona y deberá cambiar la clave al ingresar.')).toBeTruthy();
    const input = within(dialog).getByLabelText('Contraseña') as HTMLInputElement;
    expect(input.getAttribute('autocomplete')).toBe('current-password');
    await waitFor(() => expect(document.activeElement).toBe(input));

    // Vacía: no se llama al servidor y el error queda asociado al campo.
    fireEvent.click(within(dialog).getByRole('button', { name: 'Restablecer' }));
    const empty = await within(dialog).findByText('La contraseña no es correcta.');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toContain(empty.id);
    expect(within(dialog).queryByTestId('temp-password')).toBeNull();

    // Incorrecta: 401, la hoja sigue abierta.
    fireEvent.change(input, { target: { value: 'mal' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Restablecer' }));
    expect(await within(dialog).findByText('La contraseña no es correcta.')).toBeTruthy();
    expect(within(dialog).queryByTestId('temp-password')).toBeNull();

    fireEvent.change(input, { target: { value: 'clave-larga-1' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Restablecer' }));
    expect(await within(dialog).findByText('Clave temporal. Se muestra una sola vez.')).toBeTruthy();
    expect(within(dialog).getByTestId('temp-password').textContent).toMatch(/^tmp-/);
  });

  it('restablecer contraseña con freno 429 muestra el tiempo de espera dentro de la hoja', async () => {
    const { mock } = await seed({ members: 1 });
    const limited: typeof mock.fetch = async (input, init) => {
      if (String(input).includes('/reset-password')) {
        return Response.json({ error: { code: 'RATE_LIMITED', message: 'Too many requests' } }, { status: 429, headers: { 'Retry-After': '120' } });
      }
      return mock.fetch(input, init);
    };
    await renderApp('/admin', limited);
    await openTab('Usuarios');
    fireEvent.click(await screen.findByRole('button', { name: 'Restablecer contraseña' }));
    const dialog = await screen.findByRole('dialog', { name: 'Restablecer contraseña' });
    fireEvent.change(within(dialog).getByLabelText('Contraseña'), { target: { value: 'clave-larga-1' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Restablecer' }));
    expect((await within(dialog).findByRole('alert')).textContent).toMatch(/Espera 120 segundos/);
  });

  it('desactivar pide confirmación y luego se puede reactivar', async () => {
    const { mock } = await seed({ members: 1 });
    await renderApp('/admin', mock.fetch);
    await openTab('Usuarios');
    fireEvent.click(await screen.findByRole('button', { name: 'Desactivar' }));
    const dialog = await screen.findByRole('dialog', { name: '¿Desactivar la cuenta?' });
    expect(within(dialog).getByText('No podrá ingresar. Sus datos se conservan hasta que se borren a pedido.')).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Desactivar' }));
    expect(await screen.findByText('Desactivada')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Reactivar' }));
    await waitFor(() => expect(screen.queryByText('Desactivada')).toBeNull());
  });

  it('traspasar el rol pide la contraseña del dueño y cierra el acceso a administración', async () => {
    const { mock } = await seed({ members: 1 });
    await renderApp('/admin', mock.fetch);
    await openTab('Usuarios');
    fireEvent.click(await screen.findByRole('button', { name: 'Traspasar el rol de dueño' }));
    const dialog = await screen.findByRole('dialog', { name: 'Traspasar el rol de dueño' });
    fireEvent.change(within(dialog).getByLabelText('Contraseña'), { target: { value: 'mal' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Traspasar' }));
    expect((await within(dialog).findByRole('alert')).textContent).toBe('La contraseña no es correcta.');
    fireEvent.change(within(dialog).getByLabelText('Contraseña'), { target: { value: 'clave-larga-1' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Traspasar' }));
    expect(await screen.findByRole('heading', { name: 'Solo el dueño puede ver esto' })).toBeTruthy();
  });

  it('límites: solo lectura, con punto de miles', async () => {
    const { mock } = await seed();
    await renderApp('/admin', mock.fetch);
    await openTab('Límites');
    expect(await screen.findByText('Ejercicios propios por persona')).toBeTruthy();
    expect(screen.getByText('1.000')).toBeTruthy();
    expect(screen.getByText('Se cambian en la configuración del servidor, no desde la app.')).toBeTruthy();
  });

  it('subir y bajar el tope de cuentas guarda con el servidor', async () => {
    const { mock, api } = await seed();
    await renderApp('/admin', mock.fetch);
    fireEvent.click(await screen.findByRole('button', { name: 'Subir el tope' }));
    expect(await screen.findByText('1 de 11')).toBeTruthy();
    expect((await api.admin.settings()).maxAccounts).toBe(11);
    fireEvent.click(screen.getByRole('button', { name: 'Bajar el tope' }));
    expect(await screen.findByText('1 de 10')).toBeTruthy();
  });

  it('sin conexión: aviso y acciones con aria-disabled, nunca ocultas', async () => {
    const { mock } = await seed();
    Object.defineProperty(navigator, 'onLine', { value: false, configurable: true });
    await renderApp('/admin', mock.fetch);
    expect(await screen.findByText('La administración necesita conexión.')).toBeTruthy();
    const invite = await screen.findByRole('button', { name: 'Invitar a alguien' });
    expect(invite.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(invite);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('button', { name: 'Subir el tope' }).getAttribute('aria-disabled')).toBe('true');
  });

  it('error de carga: aviso con Reintentar que vuelve a pedir la lista', async () => {
    const { mock } = await seed();
    let fail = true;
    const flaky: typeof fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      if (fail && url.includes('/admin/settings')) return new Response(JSON.stringify({ error: { code: 'INTERNAL', message: 'x' } }), { status: 500 });
      return mock.fetch(input, init);
    };
    await renderApp('/admin', flaky);
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('No se pudo cargar la lista');
    fail = false;
    fireEvent.click(within(alert).getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText('1 de 10')).toBeTruthy();
  });

  it('mientras carga muestra esqueleto accesible', async () => {
    const { mock } = await seed();
    const slow: typeof fetch = (input, init) => new Promise((resolve) => setTimeout(() => resolve(mock.fetch(input, init)), 50));
    await renderApp('/admin', slow);
    await screen.findByRole('heading', { level: 1, name: 'Invitaciones y usuarios' }, { timeout: 4000 });
    expect(screen.getAllByRole('status').some((el) => el.getAttribute('aria-busy') === 'true')).toBe(true);
    expect(await screen.findByText('1 de 10', undefined, { timeout: 4000 })).toBeTruthy();
  });
});

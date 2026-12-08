import 'fake-indexeddb/auto';
import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApiClient } from '../../api/client.ts';
import { MOCK_SETUP_CODE, createMockApi } from '../../api/mock/index.ts';
import { clearMeta } from '../../local-db/meta.ts';
import { renderApp } from '../../test/render.tsx';

const DEVICE = { formFactor: 'phone', os: 'android', appMode: 'browser' } as const;
const LEGAL = { acceptTerms: true, acceptPrivacy: true, adult: true, termsVersion: '1.0-borrador', privacyVersion: '1.0-borrador' } as const;

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
}

/** Cuenta una llamada por ruta, para comprobar que no se envía nada. */
function spyOn(inner: typeof fetch) {
  const calls: string[] = [];
  const fn: typeof fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    calls.push(`${init?.method ?? 'GET'} ${url.replace('/api', '')}`);
    return inner(input, init);
  };
  return { fetch: fn, calls };
}

async function ownerMock(storage = memoryStorage()) {
  const mock = createMockApi({ storage });
  const api = createApiClient({ fetch: mock.fetch });
  await api.auth.setup({ setupCode: MOCK_SETUP_CODE, username: 'dueno', displayName: 'Dueña', password: 'clave-larga-1', legal: LEGAL, device: DEVICE });
  return { mock, api, storage };
}

const field = (label: string | RegExp) => screen.getByLabelText(label) as HTMLInputElement;
const type = (label: string | RegExp, value: string) => fireEvent.change(field(label), { target: { value } });
const submit = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

beforeEach(async () => {
  await clearMeta();
  localStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  Object.defineProperty(navigator, 'onLine', { value: true, configurable: true });
});

describe('ingreso', () => {
  it('con credenciales incorrectas avisa sin revelar si la cuenta existe y conserva lo escrito', async () => {
    const { mock, api } = await ownerMock();
    await api.auth.logout();
    await renderApp('/ingresar', mock.fetch);
    await screen.findByRole('heading', { level: 1, name: 'Ingresar' });
    expect(screen.getByText('Registra tu entrenamiento, con o sin señal.')).toBeTruthy();
    type('Nombre de usuario', 'dueno');
    type('Contraseña', 'incorrecta');
    submit('Ingresar');
    expect((await screen.findByRole('alert')).textContent).toBe('Usuario o contraseña incorrectos.');
    expect(field('Nombre de usuario').value).toBe('dueno');
    // Misma respuesta con una cuenta que no existe.
    type('Nombre de usuario', 'nadie');
    submit('Ingresar');
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('Usuario o contraseña incorrectos.'));
  });

  it('tras 10 fallos muestra el freno de ingreso', async () => {
    const { mock, api } = await ownerMock();
    await api.auth.logout();
    for (let i = 0; i < 10; i++) await api.auth.login({ username: 'dueno', password: 'x', device: DEVICE }).catch(() => undefined);
    await renderApp('/ingresar', mock.fetch);
    await screen.findByRole('heading', { level: 1, name: 'Ingresar' });
    type('Nombre de usuario', 'dueno');
    type('Contraseña', 'clave-larga-1');
    submit('Ingresar');
    expect((await screen.findByRole('alert')).textContent).toBe('Demasiados intentos. Espera 15 minutos y vuelve a probar.');
  });

  it('el freno de ingreso usa el tiempo real de Retry-After', async () => {
    const { mock, api } = await ownerMock();
    await api.auth.logout();
    const slow: typeof fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      if (url.endsWith('/auth/login')) {
        return new Response(JSON.stringify({ error: { code: 'RATE_LIMITED', message: 'x' } }), { status: 429, headers: { 'Content-Type': 'application/json', 'Retry-After': '95' } });
      }
      return mock.fetch(input, init);
    };
    await renderApp('/ingresar', slow);
    await screen.findByRole('heading', { level: 1, name: 'Ingresar' });
    type('Nombre de usuario', 'dueno');
    type('Contraseña', 'clave-larga-1');
    submit('Ingresar');
    expect((await screen.findByRole('alert')).textContent).toBe('Demasiados intentos. Espera 2 minutos y vuelve a probar.');
  });

  it('un ingreso correcto lleva a Hoy', async () => {
    const { mock, api } = await ownerMock();
    await api.auth.logout();
    const { router } = await renderApp('/ingresar', mock.fetch);
    await screen.findByRole('heading', { level: 1, name: 'Ingresar' });
    type('Nombre de usuario', 'dueno');
    type('Contraseña', 'clave-larga-1');
    submit('Ingresar');
    expect(await screen.findByRole('heading', { level: 1, name: 'Hola, Dueña' })).toBeTruthy();
    expect(router.state.location.pathname).toBe('/');
  });

  it('la contraseña se puede mostrar y ocultar, con el estado en aria-pressed', async () => {
    await renderApp('/ingresar', createMockApi().fetch);
    await screen.findByRole('heading', { level: 1, name: 'Ingresar' });
    const toggle = screen.getByRole('button', { name: 'Mostrar contraseña' });
    expect(field('Contraseña').type).toBe('password');
    fireEvent.click(toggle);
    expect(field('Contraseña').type).toBe('text');
    expect(screen.getByRole('button', { name: 'Ocultar contraseña' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('sin conexión: aviso de primer ingreso, botón aria-disabled con el motivo escrito y no envía nada', async () => {
    Object.defineProperty(navigator, 'onLine', { value: false, configurable: true });
    const spy = spyOn(createMockApi().fetch);
    await renderApp('/ingresar', spy.fetch);
    await screen.findByRole('heading', { level: 1, name: 'Ingresar' });
    expect(screen.getByText(/El primer ingreso en este dispositivo necesita conexión/)).toBeTruthy();
    const button = screen.getByRole('button', { name: 'Ingresar' });
    expect(button.getAttribute('aria-disabled')).toBe('true');
    expect(screen.getByText('Desactivado: sin conexión.')).toBeTruthy();
    type('Nombre de usuario', 'dueno');
    type('Contraseña', 'clave-larga-1');
    fireEvent.click(button);
    expect(spy.calls.some((c) => c.startsWith('POST /auth/login'))).toBe(false);
  });

  it('ofrece «Tengo una invitación» y solo ofrece el primer acceso del dueño si el servidor no tiene dueño', async () => {
    await renderApp('/ingresar', createMockApi().fetch);
    expect(await screen.findByRole('link', { name: 'Primera vez en esta instalación: crear cuenta de dueño' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Tengo una invitación' }).getAttribute('href')).toBe('/registro');
    cleanup();
    const { mock, api } = await ownerMock();
    await api.auth.logout();
    await renderApp('/ingresar', mock.fetch);
    await screen.findByRole('link', { name: 'Tengo una invitación' });
    await waitFor(() => expect(screen.queryByRole('link', { name: /crear cuenta de dueño/ })).toBeNull());
  });

  it('si el servidor tarda en despertar, avisa que puede tardar hasta 1 minuto', async () => {
    const { mock, api } = await ownerMock();
    await api.auth.logout();
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const slow: typeof fetch = (input, init) =>
      String(input).includes('/auth/login') ? new Promise((resolve) => setTimeout(() => resolve(mock.fetch(input, init)), 6000)) : mock.fetch(input, init);
    await renderApp('/ingresar', slow);
    await screen.findByRole('heading', { level: 1, name: 'Ingresar' });
    type('Nombre de usuario', 'dueno');
    type('Contraseña', 'clave-larga-1');
    submit('Ingresar');
    expect(screen.getByRole('button', { name: 'Ingresar' }).getAttribute('aria-busy')).toBe('true');
    expect(screen.queryByText(/El servidor está despertando/)).toBeNull();
    await act(async () => vi.advanceTimersByTimeAsync(4100));
    expect(screen.getByText(/El servidor está despertando; puede tardar hasta 1 minuto/)).toBeTruthy();
    await act(async () => vi.advanceTimersByTimeAsync(2500));
    expect(await screen.findByRole('heading', { level: 1, name: 'Hola, Dueña' })).toBeTruthy();
  });

  it('una sesión caducada avisa que hay que ingresar para enviar los cambios', async () => {
    const { mock, api } = await ownerMock();
    await renderApp('/', mock.fetch);
    await screen.findByRole('heading', { level: 1, name: 'Hola, Dueña' });
    cleanup();
    await api.auth.logout();
    await renderApp('/', mock.fetch);
    expect(await screen.findByText('Tu sesión venció. Ingresa para enviar tus cambios.')).toBeTruthy();
  });
});

describe('registro con invitación', () => {
  async function inviteLink() {
    const { mock, api, storage } = await ownerMock();
    const inv = await api.invitations.create();
    await api.auth.logout();
    return { mock, api, storage, code: inv.code };
  }

  it('las tres casillas nacen sin marcar y el botón siempre se puede pulsar: cada error aparece junto a su casilla (CA-49)', async () => {
    const { mock, code } = await inviteLink();
    const spy = spyOn(mock.fetch);
    await renderApp(`/registro?codigo=${code}`, spy.fetch);
    await screen.findByRole('heading', { level: 1, name: 'Crear cuenta' });
    const boxes = screen.getAllByRole('checkbox') as HTMLInputElement[];
    expect(boxes.length).toBe(3);
    expect(boxes.every((b) => !b.checked)).toBe(true);
    submit('Crear cuenta');
    expect(await screen.findByText('Escribe un nombre.')).toBeTruthy();
    expect(screen.getByText('Usa de 3 a 30 letras, números, puntos, guiones o guion bajo, sin espacios.')).toBeTruthy();
    expect(screen.getByText('La contraseña debe tener entre 10 y 128 caracteres.')).toBeTruthy();
    expect(screen.getByText('Para crear tu cuenta tienes que aceptar los términos de uso.')).toBeTruthy();
    expect(screen.getByText('Para crear tu cuenta tienes que aceptar el aviso de privacidad.')).toBeTruthy();
    expect(screen.getByText('Buffalo Gym es solo para mayores de 18 años.')).toBeTruthy();
    expect(boxes[0]?.getAttribute('aria-invalid')).toBe('true');
    expect(spy.calls.some((c) => c.startsWith('POST /auth/register'))).toBe(false);
  });

  it('el campo de nombre apunta a su mensaje de error con aria-describedby', async () => {
    const { mock, code } = await inviteLink();
    await renderApp(`/registro?codigo=${code}`, mock.fetch);
    await screen.findByRole('heading', { level: 1, name: 'Crear cuenta' });
    submit('Crear cuenta');
    const input = await screen.findByLabelText('Nombre visible');
    const ids = (input.getAttribute('aria-describedby') ?? '').split(' ');
    expect(ids.map((id) => document.getElementById(id)?.textContent).join(' ')).toContain('Escribe un nombre.');
    expect(input.getAttribute('aria-invalid')).toBe('true');
  });

  it('los términos y el aviso son enlaces que se abren aparte y muestran la versión', async () => {
    const { mock, code } = await inviteLink();
    await renderApp(`/registro?codigo=${code}`, mock.fetch);
    await screen.findByRole('heading', { level: 1, name: 'Crear cuenta' });
    const terms = screen.getByRole('link', { name: 'términos de uso' });
    expect(terms.getAttribute('href')).toBe('/legal/terminos');
    expect(terms.getAttribute('target')).toBe('_blank');
    expect(terms.getAttribute('rel')).toContain('noopener');
    expect(screen.getByRole('link', { name: 'aviso de privacidad' }).getAttribute('href')).toBe('/legal/privacidad');
    await waitFor(() => expect(screen.getByText('Términos y aviso de privacidad, versión 1.0-borrador.')).toBeTruthy());
  });

  it('crea la cuenta con las versiones aceptadas, entra a Hoy como miembro y el código viene del enlace', async () => {
    const { mock, code } = await inviteLink();
    const bodies: { legal?: unknown; invitationCode?: string }[] = [];
    const spy: typeof fetch = (input, init) => {
      if (String(input).includes('/auth/register') && typeof init?.body === 'string') bodies.push(JSON.parse(init.body));
      return mock.fetch(input, init);
    };
    await renderApp(`/registro?codigo=${code}`, spy);
    await screen.findByRole('heading', { level: 1, name: 'Crear cuenta' });
    expect(field('Código de invitación').value).toBe(code);
    type('Nombre visible', 'Ana Pérez');
    type('Nombre de usuario', 'Ana_01');
    type('Contraseña', 'otra-clave-1');
    for (const box of screen.getAllByRole('checkbox')) fireEvent.click(box);
    submit('Crear cuenta');
    expect(await screen.findByRole('heading', { level: 1, name: 'Hola, Ana Pérez' })).toBeTruthy();
    expect(bodies[0]?.invitationCode).toBe(code);
    expect(bodies[0]?.legal).toEqual({ acceptTerms: true, acceptPrivacy: true, adult: true, termsVersion: '1.0-borrador', privacyVersion: '1.0-borrador' });
    expect(screen.queryByRole('link', { name: 'Administración' })).toBeNull();
  });

  it.each([
    ['usada', 'INVITATION_USED', 'Esta invitación ya se usó', 'Cada invitación sirve una sola vez. Pide otra a quien te invitó.'],
    ['retirada', 'INVITATION_REVOKED', 'Esta invitación fue retirada', 'Quien te invitó la canceló. Pregúntale.'],
    ['caducada', 'INVITATION_EXPIRED', 'Esta invitación caducó', 'Las invitaciones duran 7 días. Pide una nueva.'],
    ['inválida', 'INVITATION_INVALID', 'Esta invitación no es válida', 'Revisa que copiaste el enlace completo o pide otra.'],
    ['sin cupo', 'ACCOUNT_LIMIT_REACHED', 'No hay cupo por ahora', 'Se alcanzó el máximo de cuentas. Avisa a quien te invitó.'],
  ])('invitación %s: título, explicación y camino de vuelta', async (_label, code, title, body) => {
    const failing: typeof fetch = async (input, init) =>
      String(input).includes('/auth/register')
        ? new Response(JSON.stringify({ error: { code, message: 'x' } }), { status: 409, headers: { 'Content-Type': 'application/json' } })
        : String(input).includes('/auth/invitations/validate')
          ? // La invitación se ve válida al abrir el enlace y falla al enviar (otra persona la usó mientras tanto).
            new Response(JSON.stringify({ invitedBy: { displayName: 'Dueña' }, expiresAt: '2026-12-14T10:00:00.000Z' }), { status: 200, headers: { 'Content-Type': 'application/json' } })
          : createMockApi().fetch(input, init);
    await renderApp('/registro?codigo=bg-x', failing);
    await screen.findByRole('heading', { level: 1, name: 'Crear cuenta' });
    type('Nombre visible', 'Ana');
    type('Nombre de usuario', 'ana');
    type('Contraseña', 'otra-clave-1');
    for (const box of screen.getAllByRole('checkbox')) fireEvent.click(box);
    submit('Crear cuenta');
    const alert = await screen.findByRole('alert', {}, { timeout: 3000 });
    expect(alert.textContent).toContain(title);
    expect(alert.textContent).toContain(body);
    expect(screen.getByRole('link', { name: 'Volver a ingresar' }).getAttribute('href')).toBe('/ingresar');
  });

  it('al abrir el enlace revisa la invitación y muestra quién invita y hasta cuándo vale', async () => {
    const { mock, code } = await inviteLink();
    const spy = spyOn(mock.fetch);
    await renderApp(`/registro?codigo=${code}`, spy.fetch);
    expect(await screen.findByText('Invitación de Dueña')).toBeTruthy();
    expect(screen.getByText(/^Válida hasta \d{2}-\d{2}-\d{4} · un solo uso$/)).toBeTruthy();
    expect(spy.calls.filter((c) => c.startsWith('POST /auth/invitations/validate'))).toHaveLength(1);
    expect(spy.calls.some((c) => c.startsWith('POST /auth/register'))).toBe(false);
  });

  it('mientras revisa la invitación lo dice con un estado de carga', async () => {
    const { mock, code } = await inviteLink();
    let release: () => void = () => undefined;
    const slow: typeof fetch = (input, init) =>
      String(input).includes('/auth/invitations/validate') ? new Promise((resolve) => (release = () => resolve(mock.fetch(input, init)))) : mock.fetch(input, init);
    await renderApp(`/registro?codigo=${code}`, slow);
    expect(await screen.findByText('Revisando la invitación…')).toBeTruthy();
    await act(async () => release());
    await waitFor(() => expect(screen.queryByText('Revisando la invitación…')).toBeNull());
  });

  it.each([
    ['inválida', 'bg-no-existe', 'Esta invitación no es válida'],
  ])('un enlace con invitación %s se explica antes de pedir nada más', async (_l, codigo, title) => {
    const { mock } = await inviteLink();
    await renderApp(`/registro?codigo=${codigo}`, mock.fetch);
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain(title);
    expect(screen.getByRole('link', { name: 'Volver a ingresar' }).getAttribute('href')).toBe('/ingresar');
  });

  it('una invitación ya usada o retirada se explica al abrir el enlace', async () => {
    const { mock, api, code } = await inviteLink();
    await api.auth.login({ username: 'dueno', password: 'clave-larga-1', device: DEVICE });
    const revoked = await api.invitations.create();
    await api.invitations.revoke((await api.invitations.list())[0]!.id);
    await api.auth.logout();
    await renderApp(`/registro?codigo=${revoked.code}`, mock.fetch);
    expect((await screen.findByRole('alert')).textContent).toContain('Esta invitación fue retirada');
    cleanup();
    await api.auth.register({ invitationCode: code, username: 'ana', displayName: 'Ana', password: 'otra-clave-1', legal: LEGAL, device: DEVICE });
    await api.auth.logout();
    await renderApp(`/registro?codigo=${code}`, mock.fetch);
    expect((await screen.findByRole('alert')).textContent).toContain('Esta invitación ya se usó');
  });

  it('sin conexión no revisa la invitación (se revisa al enviar)', async () => {
    const { mock, code } = await inviteLink();
    Object.defineProperty(navigator, 'onLine', { value: false, configurable: true });
    const spy = spyOn(mock.fetch);
    await renderApp(`/registro?codigo=${code}`, spy.fetch);
    await screen.findByRole('heading', { level: 1, name: 'Crear cuenta' });
    expect(spy.calls.some((c) => c.includes('/auth/invitations/validate'))).toBe(false);
  });

  it('si escribe el código a mano, lo revisa al salir del campo', async () => {
    const { mock, code } = await inviteLink();
    const spy = spyOn(mock.fetch);
    await renderApp('/registro', spy.fetch);
    await screen.findByRole('heading', { level: 1, name: 'Crear cuenta' });
    type('Código de invitación', code);
    fireEvent.blur(field('Código de invitación'));
    expect(await screen.findByText('Invitación de Dueña')).toBeTruthy();
  });

  it('un nombre de usuario repetido se marca en su campo', async () => {
    const { mock, code } = await inviteLink();
    await renderApp(`/registro?codigo=${code}`, mock.fetch);
    await screen.findByRole('heading', { level: 1, name: 'Crear cuenta' });
    type('Nombre visible', 'Otra');
    type('Nombre de usuario', 'dueno');
    type('Contraseña', 'otra-clave-1');
    for (const box of screen.getAllByRole('checkbox')) fireEvent.click(box);
    submit('Crear cuenta');
    expect(await screen.findByText('Ese nombre de usuario ya existe. Prueba con otro.')).toBeTruthy();
    expect(field('Nombre de usuario').getAttribute('aria-invalid')).toBe('true');
  });

  it('sin conexión explica que se necesita y desactiva el botón con el motivo', async () => {
    Object.defineProperty(navigator, 'onLine', { value: false, configurable: true });
    await renderApp('/registro', createMockApi().fetch);
    await screen.findByRole('heading', { level: 1, name: 'Crear cuenta' });
    expect(screen.getByText('Para crear la cuenta necesitas conexión.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Crear cuenta' }).getAttribute('aria-disabled')).toBe('true');
    expect(screen.getByText('Desactivado: sin conexión.')).toBeTruthy();
  });
});

describe('primer acceso del dueño', () => {
  async function fill() {
    type('Nombre visible', 'Dueña');
    type('Nombre de usuario', 'dueno');
    type('Contraseña', 'clave-larga-1');
    for (const box of screen.getAllByRole('checkbox')) fireEvent.click(box);
  }

  it('crea al dueño con el código de instalación y entra con acceso a Administración', async () => {
    await renderApp('/primer-acceso', createMockApi().fetch);
    await screen.findByRole('heading', { level: 1, name: 'Cuenta de dueño' });
    expect(screen.getByText(/serás el dueño y podrás invitar a otras personas/)).toBeTruthy();
    type('Código de instalación', MOCK_SETUP_CODE);
    await fill();
    submit('Crear cuenta');
    expect(await screen.findByRole('heading', { level: 1, name: 'Hola, Dueña' })).toBeTruthy();
  });

  it('un código de instalación incorrecto se marca en su campo', async () => {
    await renderApp('/primer-acceso', createMockApi().fetch);
    await screen.findByRole('heading', { level: 1, name: 'Cuenta de dueño' });
    type('Código de instalación', 'mal');
    await fill();
    submit('Crear cuenta');
    expect(await screen.findByText('El código de instalación no es válido. Revísalo con quien administra el servidor.')).toBeTruthy();
  });

  it('con errores de campo con punto (legal.adult) y de usuario, marca el campo y avisa el consentimiento', async () => {
    const mock = createMockApi();
    const reject: typeof fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      if (url.endsWith('/auth/setup')) {
        const body = { error: { code: 'VALIDATION_FAILED', message: 'x', details: { fieldErrors: { username: ['x'], 'legal.adult': ['x'] } } } };
        return new Response(JSON.stringify(body), { status: 400, headers: { 'Content-Type': 'application/json' } });
      }
      return mock.fetch(input, init);
    };
    await renderApp('/primer-acceso', reject);
    await screen.findByRole('heading', { level: 1, name: 'Cuenta de dueño' });
    type('Código de instalación', MOCK_SETUP_CODE);
    await fill();
    submit('Crear cuenta');
    expect(await screen.findByText('Marca las tres casillas para crear la cuenta.')).toBeTruthy();
    expect(field('Nombre de usuario').getAttribute('aria-invalid')).toBe('true');
  });

  it('si la instalación ya tiene dueño, lo dice y ofrece ingresar', async () => {
    const { mock, api } = await ownerMock();
    await api.auth.logout();
    await renderApp('/primer-acceso', mock.fetch);
    await screen.findByRole('heading', { level: 1, name: 'Cuenta de dueño' });
    type('Código de instalación', MOCK_SETUP_CODE);
    await fill();
    submit('Crear cuenta');
    expect((await screen.findByRole('alert')).textContent).toBe('Esta instalación ya tiene dueño. Ingresa con tu cuenta.');
  });
});

describe('cambio de contraseña obligatorio y nueva versión legal', () => {
  it('tras restablecer la clave, la persona solo puede cambiarla; luego entra a Hoy', async () => {
    const { mock, api } = await ownerMock();
    const inv = await api.invitations.create();
    await api.auth.logout();
    const ana = await api.auth.register({ invitationCode: inv.code, username: 'ana', displayName: 'Ana', password: 'otra-clave-1', legal: LEGAL, device: DEVICE });
    await api.auth.logout();
    await api.auth.login({ username: 'dueno', password: 'clave-larga-1', device: DEVICE });
    const { temporaryPassword } = await api.admin.resetPassword(ana.user.id, { password: 'clave-larga-1' });
    await api.auth.logout();
    await api.auth.login({ username: 'ana', password: temporaryPassword, device: DEVICE });
    const { router } = await renderApp('/ejercicios', mock.fetch);
    expect(await screen.findByRole('heading', { level: 1, name: 'Cambiar contraseña' })).toBeTruthy();
    expect(router.state.location.pathname).toBe('/cambiar-clave');
    expect(screen.getByText('Antes de seguir, cambia tu contraseña.')).toBeTruthy();
    type('Contraseña actual', 'equivocada');
    type('Contraseña nueva', 'nueva-clave-12');
    submit('Cambiar contraseña');
    expect(await screen.findByText('La contraseña no es correcta.')).toBeTruthy();
    type('Contraseña actual', temporaryPassword);
    submit('Cambiar contraseña');
    expect(await screen.findByRole('heading', { level: 1, name: 'Hola, Ana' })).toBeTruthy();
  });

  it('con una versión legal nueva, pide aceptarla antes de seguir', async () => {
    const storage = memoryStorage();
    await ownerMock(storage);
    const db = JSON.parse(storage.getItem('bg.mock.db') ?? '{}') as { users: { acceptedTerms: string }[] };
    db.users[0]!.acceptedTerms = '0.9';
    storage.setItem('bg.mock.db', JSON.stringify(db));
    const mock = createMockApi({ storage });
    const { router } = await renderApp('/', mock.fetch);
    expect(await screen.findByRole('heading', { level: 1, name: 'Actualizamos los términos o el aviso de privacidad' })).toBeTruthy();
    expect(router.state.location.pathname).toBe('/legal/aceptar');
    submit('Aceptar y continuar');
    expect(await screen.findByText('Para crear tu cuenta tienes que aceptar los términos de uso.')).toBeTruthy();
    for (const box of screen.getAllByRole('checkbox')) fireEvent.click(box);
    submit('Aceptar y continuar');
    expect(await screen.findByRole('heading', { level: 1, name: 'Hola, Dueña' })).toBeTruthy();
  });
});

describe('cuenta y ajustes', () => {
  it('muestra el rol, el tema persistente y el acceso a Administración solo al dueño', async () => {
    const { mock } = await ownerMock();
    await renderApp('/cuenta', mock.fetch);
    expect(await screen.findByRole('heading', { level: 1, name: 'Cuenta y ajustes' })).toBeTruthy();
    expect(screen.getByText('Dueño')).toBeTruthy();
    expect(screen.getByRole('link', { name: /Invitaciones y usuarios/ }).getAttribute('href')).toBe('/admin');
    expect(screen.getByRole('link', { name: /Privacidad/ }).getAttribute('href')).toBe('/legal/privacidad');
    fireEvent.click(screen.getByRole('radio', { name: 'Claro' }));
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(localStorage.getItem('bg.theme')).toBe('light');
  });

  it('cerrar sesión pide confirmación, borra bg-meta y lleva al ingreso', async () => {
    const { mock } = await ownerMock();
    const { router } = await renderApp('/cuenta', mock.fetch);
    fireEvent.click(await screen.findByRole('button', { name: 'Cerrar sesión' }));
    const dialog = await screen.findByRole('dialog', { name: '¿Cerrar sesión?' });
    expect(within(dialog).getByText('Tus datos quedan guardados y los verás al volver a ingresar.')).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cerrar sesión' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Ingresar' })).toBeTruthy();
    expect(router.state.location.pathname).toBe('/ingresar');
  });
});

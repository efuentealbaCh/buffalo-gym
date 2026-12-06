import 'fake-indexeddb/auto';
import { cleanup, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApiClient } from './api/client.ts';
import { MOCK_SETUP_CODE, createMockApi } from './api/mock/index.ts';
import { clearMeta } from './local-db/meta.ts';
import { renderApp } from './test/render.tsx';

const DEVICE = { formFactor: 'phone', os: 'android', appMode: 'browser' } as const;
const LEGAL = { acceptTerms: true, acceptPrivacy: true, adult: true, termsVersion: '1.0-borrador', privacyVersion: '1.0-borrador' } as const;

async function loggedInMock() {
  const mock = createMockApi();
  await createApiClient({ fetch: mock.fetch }).auth.setup({ setupCode: MOCK_SETUP_CODE, username: 'dueno', displayName: 'Dueña', password: 'clave-larga-1', legal: LEGAL, device: DEVICE });
  return mock;
}

beforeEach(async () => {
  await clearMeta();
});
afterEach(cleanup);

describe('rutas y shell', () => {
  it('sin sesión, Hoy lleva al ingreso', async () => {
    const { router } = await renderApp('/', createMockApi().fetch);
    expect(await screen.findByRole('heading', { level: 1, name: 'Ingresar' })).toBeTruthy();
    expect(router.state.location.pathname).toBe('/ingresar');
  });

  it('con sesión, Hoy saluda por el nombre visible y muestra los 4 destinos fijos', async () => {
    await renderApp('/', await loggedInMock().then((m) => m.fetch));
    expect(await screen.findByRole('heading', { level: 1, name: 'Hola, Dueña' })).toBeTruthy();
    const nav = screen.getByRole('navigation', { name: 'Navegación principal' });
    const links = [...nav.querySelectorAll('a')].map((a) => [a.textContent, a.getAttribute('href')]);
    expect(links).toEqual([['Hoy', '/'], ['Ejercicios', '/ejercicios'], ['Rutinas', '/rutinas'], ['Progreso', '/progreso']]);
    expect(nav.querySelector('a[aria-current="page"]')?.textContent).toBe('Hoy');
  });

  it('el enlace «Saltar al contenido» apunta al contenido principal', async () => {
    await renderApp('/', await loggedInMock().then((m) => m.fetch));
    await screen.findByRole('heading', { level: 1, name: 'Hola, Dueña' });
    expect(screen.getByRole('link', { name: 'Saltar al contenido' }).getAttribute('href')).toBe('#main');
    expect(document.getElementById('main')?.tagName).toBe('MAIN');
  });

  it('al cambiar de pantalla el foco pasa al título', async () => {
    await renderApp('/ejercicios', await loggedInMock().then((m) => m.fetch));
    const h1 = await screen.findByRole('heading', { level: 1, name: 'Ejercicios' });
    await waitFor(() => expect(document.activeElement).toBe(h1));
  });

  it('con sesión, el ingreso lleva a Hoy', async () => {
    const { router } = await renderApp('/ingresar', await loggedInMock().then((m) => m.fetch));
    await screen.findByRole('heading', { level: 1, name: 'Hola, Dueña' });
    expect(router.state.location.pathname).toBe('/');
  });

  it('los términos y la privacidad se leen sin sesión', async () => {
    await renderApp('/legal/terminos', createMockApi().fetch);
    expect(await screen.findByRole('heading', { level: 1, name: 'Términos de uso' })).toBeTruthy();
  });
});

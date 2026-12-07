import 'fake-indexeddb/auto';
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DISMISS_KEY } from '../../pwa/install-dismiss.ts';
import { captureInstallPrompt } from '../../pwa/install-prompt.ts';
import { clearMeta } from '../../local-db/meta.ts';
import { renderApp } from '../../test/render.tsx';
import { resetCatalogDb, seedOwner } from '../../test/seed.ts';

const CHROME_ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36';
const SAFARI_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
const CHROME_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/130.0.0.0 Mobile/15E148 Safari/604.1';
const CHROME_WIN = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';
const realUA = navigator.userAgent;

function useUserAgent(ua: string) {
  Object.defineProperty(navigator, 'userAgent', { value: ua, configurable: true });
}

beforeEach(async () => {
  await clearMeta();
  await resetCatalogDb();
  localStorage.clear();
  captureInstallPrompt();
});
afterEach(() => {
  cleanup();
  useUserAgent(realUA);
  Object.defineProperty(navigator, 'onLine', { value: true, configurable: true });
  Reflect.deleteProperty(window, 'matchMedia');
});

function fireInstallPrompt() {
  const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
    prompt: vi.fn().mockResolvedValue(undefined),
    userChoice: Promise.resolve({ outcome: 'accepted' as const }),
  });
  act(() => void window.dispatchEvent(event));
  return event;
}

describe('guía de instalación (CA-67 a CA-69)', () => {
  it('Android con aviso del navegador: el botón «Instalar app» lo abre', async () => {
    useUserAgent(CHROME_ANDROID);
    const { mock } = await seedOwner();
    await renderApp('/instalar', mock.fetch);
    expect(await screen.findByText('Te detectamos en Android con Chrome.')).toBeTruthy();
    const event = fireInstallPrompt();
    expect(await screen.findByText('Si no aparece la ventana: menú ⋮ de Chrome, luego «Instalar app».')).toBeTruthy();
    fireEvent.click(await screen.findByRole('button', { name: 'Instalar app' }));
    await waitFor(() => expect(event.prompt).toHaveBeenCalledTimes(1));
    // El aviso del navegador se usa una sola vez: después quedan los pasos del menú.
    expect(await screen.findByText('Toca el menú ⋮ de Chrome, arriba a la derecha.')).toBeTruthy();
  });

  it('Android sin aviso: da los pasos del menú de Chrome', async () => {
    useUserAgent(CHROME_ANDROID);
    const { mock } = await seedOwner();
    await renderApp('/instalar', mock.fetch);
    expect(await screen.findByText('Toca el menú ⋮ de Chrome, arriba a la derecha.')).toBeTruthy();
    expect(screen.getByText('Elige «Instalar app» o «Agregar a la pantalla principal».')).toBeTruthy();
    expect(screen.getByText('Confirma. Buffalo Gym queda en tu lista de apps.')).toBeTruthy();
    expect(screen.queryByText(/Qué debes saber en iPhone/)).toBeNull();
  });

  it('iPhone con Safari: pasos de Compartir y el aviso de los límites de iOS', async () => {
    useUserAgent(SAFARI_IPHONE);
    const { mock } = await seedOwner();
    await renderApp('/instalar', mock.fetch);
    expect(await screen.findByText('Te detectamos en iPhone con Safari.')).toBeTruthy();
    expect(screen.getByText(/Toca el botón Compartir/)).toBeTruthy();
    expect(screen.getByText('Baja y elige «Agregar a inicio».')).toBeTruthy();
    expect(screen.getByText('Qué debes saber en iPhone')).toBeTruthy();
    expect(screen.getByText(/iOS puede borrar los datos guardados en el teléfono/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Instalar app' })).toBeNull();
  });

  it('iPhone con otro navegador: pide abrir en Safari y copia el enlace', async () => {
    useUserAgent(CHROME_IPHONE);
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    const { mock } = await seedOwner();
    await renderApp('/instalar', mock.fetch);
    expect(await screen.findByText('Abre esta página en Safari')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Copiar enlace' }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(window.location.href));
    expect(await screen.findByText('Copiado')).toBeTruthy();
    expect(screen.queryByText('Baja y elige «Agregar a inicio».')).toBeNull();
  });

  it('en un computador explica la instalación del navegador', async () => {
    useUserAgent(CHROME_WIN);
    const { mock } = await seedOwner();
    await renderApp('/instalar', mock.fetch);
    expect(await screen.findByText('Te detectamos en un computador.')).toBeTruthy();
  });

  it('si ya está instalada no muestra la guía (CA-68)', async () => {
    useUserAgent(CHROME_ANDROID);
    window.matchMedia = ((query: string) => ({ matches: query.includes('standalone'), media: query, addEventListener: () => undefined, removeEventListener: () => undefined })) as unknown as typeof window.matchMedia;
    const { mock } = await seedOwner();
    await renderApp('/instalar', mock.fetch);
    expect(await screen.findByText('Ya está instalada')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Ir a Hoy' }).getAttribute('href')).toBe('/');
    expect(screen.queryByText('Toca el menú ⋮ de Chrome, arriba a la derecha.')).toBeNull();
  });

  it('sin conexión la guía se ve y el botón de instalar queda aria-disabled con el motivo', async () => {
    useUserAgent(CHROME_ANDROID);
    const { mock } = await seedOwner();
    await renderApp('/', mock.fetch);
    await screen.findByRole('heading', { level: 1, name: 'Hola, Dueña' });
    cleanup();
    Object.defineProperty(navigator, 'onLine', { value: false, configurable: true });
    await renderApp('/instalar', mock.fetch);
    fireInstallPrompt();
    expect(await screen.findByText('Esta guía se ve sin conexión. Para instalar, vuelve a abrir la página con señal.')).toBeTruthy();
    expect((await screen.findByRole('button', { name: 'Instalar app' })).getAttribute('aria-disabled')).toBe('true');
  });

  it('«Ahora no» la descarta por 30 días y el aviso de Hoy desaparece', async () => {
    useUserAgent(CHROME_ANDROID);
    const { mock } = await seedOwner();
    await renderApp('/', mock.fetch);
    expect(await screen.findByText('Instala la app')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Ver cómo' }).getAttribute('href')).toBe('/instalar');
    cleanup();
    const { router } = await renderApp('/instalar', mock.fetch);
    fireEvent.click(await screen.findByRole('button', { name: 'Ahora no (no vuelve a salir por 30 días)' }));
    expect(localStorage.getItem(DISMISS_KEY)).not.toBeNull();
    await act(async () => void (await router.navigate({ to: '/' })));
    await screen.findByRole('heading', { level: 1, name: 'Hola, Dueña' });
    expect(screen.queryByText('Instala la app')).toBeNull();
  });

  it('desde la guía se sigue a «Mi gimnasio»', async () => {
    useUserAgent(CHROME_ANDROID);
    const { mock } = await seedOwner();
    await renderApp('/instalar', mock.fetch);
    expect((await screen.findByRole('link', { name: 'Seguir: marcar «Mi gimnasio»' })).getAttribute('href')).toBe('/ejercicios?gym=1');
  });
});

import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderInRouter } from '../../test/render.tsx';
import { SavedDemosCard } from './SavedDemosCard.tsx';
import { CLIP_CACHE, IMAGE_CACHE, mediaUrl, saveClip } from './media-cache.ts';
import { setManifestSource } from './manifest.ts';
import { SAVE_DEMOS_KEY } from './save-setting.ts';
import { setupMedia, stubMatchMedia } from './player-test-utils.tsx';

beforeEach(() => {
  stubMatchMedia();
  localStorage.clear();
});
afterEach(() => {
  cleanup();
  setManifestSource(null);
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function mount(withClip = true) {
  const env = setupMedia({ withClip });
  setManifestSource(async () => env.manifest);
  await renderInRouter(<SavedDemosCard />);
  return env;
}

describe('Ajustes: Demostraciones', () => {
  it('sin manifiesto (build sin medios) la tarjeta no aparece', async () => {
    await renderInRouter(<SavedDemosCard />);
    await new Promise((r) => setTimeout(r, 20));
    expect(screen.queryByRole('heading', { name: 'Demostraciones' })).toBeNull();
  });

  it('el interruptor viene activado, con texto «Activado», y la ayuda dice cuánto ocupa cada una', async () => {
    await mount();
    const toggle = await screen.findByRole('switch', { name: /Guardar demostraciones para usar sin conexión/u });
    expect(toggle.getAttribute('aria-checked')).toBe('true');
    expect(within(toggle).getByText('Activado')).toBeTruthy();
    expect(screen.getByText('Cada una ocupa cerca de 2 KB. Se descargan al verlas.')).toBeTruthy();
  });

  it('apagar el interruptor guarda 0 en el dispositivo y no borra lo guardado', async () => {
    const { media } = await mount();
    await saveClip(media.clip!);
    const toggle = await screen.findByRole('switch');
    fireEvent.click(toggle);
    expect(localStorage.getItem(SAVE_DEMOS_KEY)).toBe('0');
    expect(toggle.getAttribute('aria-checked')).toBe('false');
    expect(within(toggle).getByText('Desactivado')).toBeTruthy();
    await screen.findByText(/1 demostración guardada/u);
  });

  it('muestra el uso con plural: 0 → «demostraciones», 1 → «demostración»', async () => {
    const { media } = await mount();
    expect(await screen.findByText(/0 demostraciones guardadas · 0 KB/u)).toBeTruthy();
    cleanup();
    await saveClip(media.clip!);
    await renderInRouter(<SavedDemosCard />);
    expect(await screen.findByText(`1 demostración guardada · ${Math.round((media.clip!.bytes + 0) / 1000)} KB`)).toBeTruthy();
  });

  it('«Borrar demostraciones» pide confirmación con el espacio que libera y no cambia nada al cancelar', async () => {
    const { media, fake } = await mount();
    await saveClip(media.clip!);
    cleanup();
    await renderInRouter(<SavedDemosCard />);
    const clear = await screen.findByRole('button', { name: 'Borrar demostraciones' });
    await waitFor(() => expect(clear.getAttribute('aria-disabled')).toBeNull());
    fireEvent.click(clear);
    const dialog = await screen.findByRole('dialog', { name: '¿Borrar las demostraciones guardadas?' });
    expect(within(dialog).getByText(/Se liberan 2 KB\. Tu historial y tus rutinas no cambian\./u)).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(fake.stores.get(CLIP_CACHE)?.size).toBe(1);
  });

  it('confirmar vacía las dos cachés y el uso vuelve a cero', async () => {
    const { media, fake } = await mount();
    await saveClip(media.clip!);
    await (await fake.caches.open(IMAGE_CACHE)).put(mediaUrl(media.pose1.file), new Response('x'));
    cleanup();
    await renderInRouter(<SavedDemosCard />);
    const clear = await screen.findByRole('button', { name: 'Borrar demostraciones' });
    await waitFor(() => expect(clear.getAttribute('aria-disabled')).toBeNull());
    fireEvent.click(clear);
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Borrar' }));
    await screen.findByText(/0 demostraciones guardadas · 0 KB/u);
    expect(fake.stores.has(CLIP_CACHE)).toBe(false);
    expect(fake.stores.has(IMAGE_CACHE)).toBe(false);
  });

  it('con nada guardado el botón de borrar queda inactivo (aria-disabled) y no abre la confirmación', async () => {
    await mount();
    const button = await screen.findByRole('button', { name: 'Borrar demostraciones' });
    expect(button.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(button);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('el uso de espacio es un role=status que se actualiza sin desmontarse al borrar', async () => {
    const { media } = await mount();
    await saveClip(media.clip!);
    cleanup();
    await renderInRouter(<SavedDemosCard />);
    const status = await screen.findByRole('status');
    await waitFor(() => expect(status.textContent).toMatch(/1 demostración guardada/u));
    const clear = screen.getByRole('button', { name: 'Borrar demostraciones' });
    fireEvent.click(clear);
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Borrar' }));
    await waitFor(() => expect(status.textContent).toMatch(/0 demostraciones guardadas/u));
    expect(screen.getByRole('status')).toBe(status);
  });
});

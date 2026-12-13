import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderInRouter } from '../../test/render.tsx';
import type { ExerciseView } from '../catalog/exercises.ts';
import { ExecutionButton } from './ExecutionButton.tsx';
import { mediaUrl } from './media-cache.ts';
import { setManifestSource } from './manifest.ts';
import { SAVE_DEMOS_KEY } from './save-setting.ts';
import { setupMedia, stubMatchMedia, stubMediaElement, stubOnline } from './player-test-utils.tsx';

const TIPS = ['Acuéstate en el banco.', 'Baja la barra con control.', 'No rebotes la barra.', 'Inhala al bajar.'];
const exercise = (patch: Partial<ExerciseView> = {}): ExerciseView =>
  ({ id: 'ex1', source: 'catalog', name: 'Press de banca con barra', nameEn: 'Bench Press', bodyPart: 'chest', primaryMuscle: 'pectorals', instructions: [], ...patch }) as ExerciseView;

beforeEach(() => {
  stubMatchMedia();
  stubOnline(true);
  localStorage.clear();
});
afterEach(() => {
  cleanup();
  setManifestSource(null);
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

async function mountButton(props: Partial<React.ComponentProps<typeof ExecutionButton>> & { exercise?: ExerciseView; withClip?: boolean } = {}) {
  const env = setupMedia(props.withClip ? { withClip: true } : {});
  setManifestSource(async () => env.manifest);
  const view = await renderInRouter(<ExecutionButton exercise={props.exercise ?? exercise()} variant={props.variant ?? 'pill'} {...(props.restEndsAt !== undefined ? { restEndsAt: props.restEndsAt } : {})} />);
  return { ...env, ...view };
}

describe('botón «Ver ejecución»: dónde aparece', () => {
  it('con medio: «Ver» con nombre accesible «Ver ejecución: {ejercicio}» (2.5.3) y objetivo de 44 px', async () => {
    await mountButton();
    const button = await screen.findByRole('button', { name: 'Ver ejecución: Press de banca con barra' });
    expect(button.textContent).toContain('Ver');
    expect(button.className).toContain('exec-pill');
  });

  it('la variante inline dice «Ver ejecución»', async () => {
    await mountButton({ variant: 'inline' });
    const button = await screen.findByRole('button', { name: 'Ver ejecución: Press de banca con barra' });
    expect(button.textContent).toContain('Ver ejecución');
  });

  it('sin medio pero con consejos: botón visible (la hoja abre en Consejos)', async () => {
    await mountButton({ exercise: exercise({ nameEn: 'Other Press', instructions: TIPS }) });
    expect(await screen.findByRole('button', { name: /Ver ejecución:/u })).toBeTruthy();
  });

  it('sin medio y sin consejos: sin botón', async () => {
    await mountButton({ exercise: exercise({ nameEn: 'Other Press' }) });
    await act(async () => undefined);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('ejercicio propio, cardio, estiramiento y movilidad: sin botón', async () => {
    for (const patch of [
      { source: 'custom' as const, nameEn: undefined },
      { bodyPart: 'cardio' as const, primaryMuscle: 'cardiovascular' as const, nameEn: 'Bench Press' },
      { nameEn: 'Bench stretch' },
    ]) {
      cleanup();
      await mountButton({ exercise: exercise({ ...patch, instructions: TIPS }) });
      await act(async () => undefined);
      expect(screen.queryByRole('button')).toBeNull();
    }
  });

  it('el póster solo existe con medio: sin medio y con consejos no hay póster', async () => {
    await mountButton({ variant: 'poster', exercise: exercise({ nameEn: 'Other Press', instructions: TIPS }) });
    await act(async () => undefined);
    expect(screen.queryByRole('button')).toBeNull();
  });
});

describe('póster de la ficha', () => {
  it('muestra la pose 1 (carga diferida), «Ver ejecución», la pista y el crédito', async () => {
    const { media, container } = await mountButton({ variant: 'poster' });
    const button = await screen.findByRole('button', { name: 'Ver ejecución: Press de banca con barra' });
    const img = within(button).getByAltText('Posición inicial de Press de banca con barra');
    expect(img.getAttribute('src')).toBe(mediaUrl(media.pose1.file));
    expect(img.getAttribute('loading')).toBe('lazy');
    expect(button.textContent).toContain('Ver ejecución');
    expect(button.textContent).toContain('Mira el movimiento en 2 posiciones');
    expect(container.textContent).toContain('Ilustraciones: Everkinetic');
  });

  it('con clip la pista habla de vídeo sin sonido', async () => {
    await mountButton({ variant: 'poster', withClip: true });
    const button = await screen.findByRole('button', { name: /Ver ejecución:/u });
    expect(button.textContent).toContain('Mira el movimiento en vídeo, sin sonido.');
  });

  it('no pide nada a la red hasta abrir: solo la imagen del póster (que es de este origen)', async () => {
    const { fetchSpy } = await mountButton({ variant: 'poster', withClip: true });
    await screen.findByRole('button', { name: /Ver ejecución:/u });
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

describe('hoja «Cómo se hace»', () => {
  async function open(props: Parameters<typeof mountButton>[0] = {}) {
    const result = await mountButton(props);
    const button = await screen.findByRole('button', { name: /Ver ejecución:/u });
    button.focus();
    fireEvent.click(button);
    return { ...result, button };
  }

  it('abre como diálogo modal con el título enfocado, el nombre del ejercicio y la pestaña Ejecución', async () => {
    await open();
    const dialog = await screen.findByRole('dialog', { name: 'Cómo se hace' });
    expect(dialog.textContent).toContain('Press de banca con barra');
    await waitFor(() => expect(document.activeElement).toBe(within(dialog).getByRole('heading', { name: 'Cómo se hace' })));
    expect(within(dialog).getByRole('tab', { name: 'Ejecución' }).getAttribute('aria-selected')).toBe('true');
    expect(within(dialog).getByRole('tab', { name: 'Consejos' }).getAttribute('aria-selected')).toBe('false');
    expect(within(dialog).getByRole('tabpanel', { name: 'Ejecución' })).toBeTruthy();
  });

  it('Esc cierra la hoja y el foco vuelve al botón', async () => {
    const { button } = await open();
    const dialog = await screen.findByRole('dialog');
    fireEvent.keyDown(dialog, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(button));
  });

  it('el botón Cerrar cierra y devuelve el foco', async () => {
    const { button } = await open();
    fireEvent.click(await screen.findByRole('button', { name: 'Cerrar' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(button));
  });

  it('las flechas cambian de pestaña y solo la activa está en el orden de tabulación', async () => {
    await open({ exercise: exercise({ instructions: TIPS }) });
    const moveTab = await screen.findByRole('tab', { name: 'Ejecución' });
    const tipsTab = screen.getByRole('tab', { name: 'Consejos' });
    expect(moveTab.getAttribute('tabindex')).toBe('0');
    expect(tipsTab.getAttribute('tabindex')).toBe('-1');
    fireEvent.keyDown(moveTab, { key: 'ArrowRight' });
    expect(tipsTab.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(tipsTab);
    expect(screen.getByText('Baja la barra con control.')).toBeTruthy();
    fireEvent.keyDown(tipsTab, { key: 'ArrowLeft' });
    expect(moveTab.getAttribute('aria-selected')).toBe('true');
  });

  it('Consejos muestra el aviso orientativo antes de los cuatro bloques', async () => {
    await open({ exercise: exercise({ instructions: TIPS }) });
    fireEvent.click(await screen.findByRole('tab', { name: 'Consejos' }));
    const panel = screen.getByRole('tabpanel', { name: 'Consejos' });
    expect(within(panel).getByText(/Demostración y consejos orientativos/u)).toBeTruthy();
    for (const name of ['Posición inicial', 'Ejecución', 'Errores comunes', 'Respiración']) expect(within(panel).getByRole('heading', { name })).toBeTruthy();
    expect(within(panel).getByText('Acuéstate en el banco.')).toBeTruthy();
    // Orden: el aviso va antes que el primer bloque.
    const html = panel.innerHTML;
    expect(html.indexOf('Demostración y consejos orientativos')).toBeLessThan(html.indexOf('Posición inicial'));
  });

  it('sin consejos publicados, la pestaña Consejos lo dice', async () => {
    await open();
    fireEvent.click(await screen.findByRole('tab', { name: 'Consejos' }));
    expect(within(screen.getByRole('tabpanel', { name: 'Consejos' })).getByText('Aún no hay consejos de técnica para este ejercicio.')).toBeTruthy();
  });

  it('sin demostración abre directo en Consejos, con el aviso «Sin demostración todavía»', async () => {
    await open({ exercise: exercise({ nameEn: 'Other Press', instructions: TIPS }) });
    const tipsTab = await screen.findByRole('tab', { name: 'Consejos' });
    expect(tipsTab.getAttribute('aria-selected')).toBe('true');
    const panel = screen.getByRole('tabpanel', { name: 'Consejos' });
    expect(within(panel).getByText('Sin demostración todavía')).toBeTruthy();
    // La pestaña Ejecución explica lo mismo y ofrece ir a los consejos.
    fireEvent.click(screen.getByRole('tab', { name: 'Ejecución' }));
    fireEvent.click(within(screen.getByRole('tabpanel', { name: 'Ejecución' })).getByRole('button', { name: 'Leer los consejos' }));
    expect(tipsTab.getAttribute('aria-selected')).toBe('true');
  });

  it('en la pestaña Ejecución, «Leer los consejos» del estado sin conexión cambia de pestaña', async () => {
    stubOnline(false);
    await open({ exercise: exercise({ instructions: TIPS }) });
    const panel = await screen.findByRole('tabpanel', { name: 'Ejecución' });
    for (const img of panel.querySelectorAll('img')) fireEvent.error(img);
    fireEvent.click(within(panel).getByRole('button', { name: 'Leer los consejos' }));
    expect(screen.getByRole('tab', { name: 'Consejos' }).getAttribute('aria-selected')).toBe('true');
  });

  it('abrir la hoja no hace ninguna petición a otro origen: solo /exercise-media/', async () => {
    const { media } = await open();
    const dialog = await screen.findByRole('dialog');
    const sources = [...dialog.querySelectorAll('img')].map((i) => i.getAttribute('src') ?? '');
    expect(sources).toEqual([mediaUrl(media.pose1.file), mediaUrl(media.pose2.file)]);
    expect(sources.every((s) => s.startsWith('/exercise-media/'))).toBe(true);
  });

  it('la hoja en escritorio no tiene pestañas: animación y consejos van juntos y el aviso sale una vez', async () => {
    stubMatchMedia({ wide: true });
    await open({ exercise: exercise({ instructions: TIPS }) });
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).queryByRole('tablist')).toBeNull();
    expect(within(dialog).getByText('Baja la barra con control.')).toBeTruthy();
    expect(within(dialog).getAllByText(/Demostración y consejos orientativos/u)).toHaveLength(1);
  });

  it('con un clip la hoja guarda y reproduce sin salir del origen', async () => {
    stubMediaElement();
    const { media } = await open({ withClip: true });
    await screen.findByText('Guardada en tu teléfono');
    expect(media.clip).not.toBeNull();
  });
});

describe('franja de descanso (sesión)', () => {
  it('muestra «Descanso 1:12 · sigue corriendo» y baja cada segundo; al terminar desaparece', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
    vi.setSystemTime(new Date('2026-12-12T12:00:00Z'));
    const endsAt = Date.now() + 72_000;
    await mountButton({ variant: 'inline', restEndsAt: endsAt });
    const button = await screen.findByRole('button', { name: /Ver ejecución:/u });
    fireEvent.click(button);
    expect(await screen.findByText('Descanso 1:12 · sigue corriendo')).toBeTruthy();
    act(() => void vi.advanceTimersByTime(2000));
    expect(screen.getByText('Descanso 1:10 · sigue corriendo')).toBeTruthy();
    act(() => void vi.advanceTimersByTime(80_000));
    // La franja desaparece; «Descanso terminado» se anuncia en la región de estado (sr-only), no en la franja.
    expect(screen.queryByRole('timer')).toBeNull();
    expect(screen.queryByText(/Descanso \d/u)).toBeNull();
  });

  it('sin descanso en curso no hay franja', async () => {
    const { } = await mountButton({ variant: 'inline', restEndsAt: null });
    fireEvent.click(await screen.findByRole('button', { name: /Ver ejecución:/u }));
    await screen.findByRole('dialog');
    expect(screen.queryByText(/Descanso/u)).toBeNull();
  });
});

describe('foco y anuncios dentro de la hoja real (2.4.3, 4.1.3)', () => {
  async function openSheet(props: Parameters<typeof mountButton>[0] = {}) {
    const result = await mountButton(props);
    fireEvent.click(await screen.findByRole('button', { name: /Ver ejecución:/u }));
    const dialog = await screen.findByRole('dialog');
    return { ...result, dialog };
  }

  it('Reintentar devuelve el foco al título de la hoja, no a <body>', async () => {
    const { dialog } = await openSheet();
    fireEvent.error(dialog.querySelector('img')!);
    const retry = within(dialog).getByRole('button', { name: 'Reintentar' });
    retry.focus();
    fireEvent.click(retry);
    expect(document.activeElement).toBe(within(dialog).getByRole('heading', { name: 'Cómo se hace' }));
  });

  it('Descargar y Quitar devuelven el foco al título de la hoja', async () => {
    localStorage.setItem(SAVE_DEMOS_KEY, '0');
    stubMediaElement();
    const { dialog } = await openSheet({ withClip: true });
    const title = within(dialog).getByRole('heading', { name: 'Cómo se hace' });
    const download = await within(dialog).findByRole('button', { name: /Descargar para ver sin conexión/u });
    download.focus();
    fireEvent.click(download);
    const remove = await within(dialog).findByRole('button', { name: 'Quitar la demostración guardada en tu teléfono' });
    expect(document.activeElement).toBe(title);
    remove.focus();
    fireEvent.click(remove);
    await within(dialog).findByRole('button', { name: /Descargar para ver sin conexión/u });
    expect(document.activeElement).toBe(title);
  });

  it('el diálogo incluye el ejercicio en su descripción accesible', async () => {
    const { dialog } = await openSheet();
    const ids = dialog.getAttribute('aria-describedby') ?? '';
    expect(ids.split(' ').map((id) => document.getElementById(id)?.textContent)).toContain('Press de banca con barra');
  });

  it('sin consejos publicados el escenario no promete los pasos escritos en Consejos', async () => {
    const { dialog } = await openSheet();
    const stage = within(dialog).getByRole('img');
    expect(stage.getAttribute('aria-label')).toContain('Animación de Press de banca con barra');
    expect(stage.getAttribute('aria-label')).not.toContain('Consejos');
  });

  it('con consejos publicados sí remite a Consejos', async () => {
    const { dialog } = await openSheet({ exercise: exercise({ instructions: TIPS }) });
    expect(within(dialog).getByRole('img').getAttribute('aria-label')).toContain('Los pasos escritos están en Consejos.');
  });

  it('«Guardada en tu teléfono» se anuncia en un role=status que ya estaba montado', async () => {
    localStorage.setItem(SAVE_DEMOS_KEY, '0');
    stubMediaElement();
    const { dialog } = await openSheet({ withClip: true });
    const download = await within(dialog).findByRole('button', { name: /Descargar para ver sin conexión/u });
    const regions = within(dialog).getAllByRole('status');
    fireEvent.click(download);
    await within(dialog).findByRole('button', { name: 'Quitar la demostración guardada en tu teléfono' });
    const announcing = within(dialog).getAllByRole('status').filter((r) => r.textContent?.includes('Guardada en tu teléfono'));
    expect(announcing).toHaveLength(1);
    expect(regions).toContain(announcing[0]);
  });
});

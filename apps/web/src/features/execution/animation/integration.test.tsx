import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderInRouter } from '../../../test/render.tsx';
import type { ExerciseView } from '../../catalog/exercises.ts';
import { ExecutionButton } from '../ExecutionButton.tsx';
import { setManifestSource } from '../manifest.ts';
import { stubMatchMedia, stubOnline } from '../player-test-utils.tsx';
import { makeManifest } from '../test-utils.ts';
import { setLibrarySource } from './library.ts';
import curl from '../../../assets/exercise-animation/patterns/elbow-flexion.json';

const exercise = (patch: Partial<ExerciseView> = {}): ExerciseView =>
  ({ id: 'ex1', source: 'catalog', name: 'Curl con mancuernas', nameEn: 'Dumbbell curl', bodyPart: 'arms', primaryMuscle: 'biceps', secondaryMuscles: ['forearms'], instructions: [], ...patch }) as ExerciseView;

const activePattern = (author: 'ai-assistant' | 'human' = 'ai-assistant') => ({
  ...curl,
  author,
  exercises: curl.exercises.map((e) => ({ ...e, status: 'active', reviewedAt: '2026-12-12' })),
});

async function mount(variant: 'poster' | 'pill' | 'inline', opts: { author?: 'ai-assistant' | 'human'; withMedia?: boolean; exercise?: ExerciseView } = {}) {
  setLibrarySource(async () => [activePattern(opts.author)]);
  const { manifest } = makeManifest(opts.withMedia ? [{ nameEn: 'Dumbbell curl', clip: new Uint8Array(1500).fill(2) }] : []);
  setManifestSource(async () => manifest);
  return renderInRouter(<ExecutionButton exercise={opts.exercise ?? exercise()} variant={variant} />);
}

let fetchSpy: ReturnType<typeof vi.fn>;
beforeEach(() => {
  stubMatchMedia();
  stubOnline(false);
  localStorage.clear();
  fetchSpy = vi.fn();
  vi.stubGlobal('fetch', fetchSpy);
});
afterEach(() => {
  cleanup();
  setLibrarySource(null);
  setManifestSource(null);
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('ficha: póster de la animación propia', () => {
  it('muestra el póster SVG estático, la pista, el crédito propio y ninguna imagen', async () => {
    const { container } = await mount('poster');
    const button = await screen.findByRole('button', { name: 'Ver ejecución: Curl con mancuernas' });
    expect(button.querySelector('.pv.own svg.an')).not.toBeNull();
    expect(button.querySelector('img')).toBeNull();
    expect(within(button).getByText('Mira el movimiento animado.')).toBeTruthy();
    expect(screen.getByText('Animación hecha para Buffalo Gym con un asistente de IA. Licencia Apache-2.0.')).toBeTruthy();
    expect(container.querySelector('.exec-credit a')).toBeNull();
  });

  it('con author «human» el crédito dice «propia»', async () => {
    await mount('poster', { author: 'human' });
    await screen.findByRole('button', { name: /Ver ejecución/u });
    expect(screen.getByText('Animación propia de Buffalo Gym.')).toBeTruthy();
  });

  it('gana sobre el clip y las poses de terceros del mismo ejercicio: ningún medio ni descarga', async () => {
    await mount('poster', { withMedia: true });
    fireEvent.click(await screen.findByRole('button', { name: /Ver ejecución/u }));
    await screen.findByRole('img', { name: /^Animación de Curl con mancuernas\./u });
    expect(screen.queryByRole('button', { name: /Descargar/u })).toBeNull();
    expect(document.querySelector('video, img.exec-media')).toBeNull();
  });
});

describe('rutina y sesión: botón con la hoja', () => {
  it.each(['pill', 'inline'] as const)('la variante %s abre la hoja en «Ejecución» con la animación, sin red', async (variant) => {
    await mount(variant);
    fireEvent.click(await screen.findByRole('button', { name: 'Ver ejecución: Curl con mancuernas' }));
    const stage = await screen.findByRole('img', { name: /^Animación de Curl con mancuernas\./u });
    expect(stage.querySelector('svg.an')).not.toBeNull();
    expect(screen.getByRole('tab', { name: 'Ejecución' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('button', { name: 'Pausar' })).toBeTruthy();
    expect(screen.getByText(/Demostración y consejos orientativos/u)).toBeTruthy();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('con movimiento reducido no arranca sola: muestra el selector de posiciones', async () => {
    stubMatchMedia({ reduced: true });
    await mount('pill');
    fireEvent.click(await screen.findByRole('button', { name: /Ver ejecución/u }));
    await screen.findByRole('img', { name: /^Animación de Curl/u });
    expect(screen.getByRole('button', { name: 'Posición 2 de 2' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Pausar' })).toBeNull();
  });

  it('un ejercicio sin animación activa conserva el flujo anterior (sin botón si no hay nada que mostrar)', async () => {
    await mount('pill', { exercise: exercise({ nameEn: 'Treadmill run' }) });
    await act(async () => undefined);
    await waitFor(() => expect(screen.queryByRole('button')).toBeNull());
  });
});

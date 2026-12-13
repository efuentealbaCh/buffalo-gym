import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import curl from '../../../assets/exercise-animation/patterns/elbow-flexion.json';
import { AnimationCreditsNote } from './AnimationCreditsNote.tsx';
import { setLibrarySource } from './library.ts';

afterEach(() => {
  cleanup();
  setLibrarySource(null);
});
const active = (author: 'ai-assistant' | 'human') => ({ ...curl, author, exercises: curl.exercises.map((e) => ({ ...e, status: 'active', reviewedAt: '2026-12-12' })) });

describe('Créditos de las animaciones propias', () => {
  it('con animaciones hechas con un asistente de IA, dice la frase de legal', async () => {
    setLibrarySource(async () => [active('ai-assistant')]);
    render(<AnimationCreditsNote />);
    expect(await screen.findByText(/hechas con un asistente de IA, y tienen licencia Apache-2\.0/u)).toBeTruthy();
  });

  it('con animaciones hechas por personas no afirma que sean de IA', async () => {
    setLibrarySource(async () => [active('human')]);
    render(<AnimationCreditsNote />);
    expect(await screen.findByText('Animación propia de Buffalo Gym.')).toBeTruthy();
    expect(screen.queryByText(/asistente de IA/u)).toBeNull();
  });

  it('sin animaciones activas (solo borradores) no muestra nada', async () => {
    setLibrarySource(async () => [curl]);
    const { container } = render(<AnimationCreditsNote />);
    await new Promise((r) => setTimeout(r, 20));
    expect(container.textContent).toBe('');
  });
});

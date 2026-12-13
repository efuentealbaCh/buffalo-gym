import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ReducedControls } from './PlayerControls.tsx';

afterEach(cleanup);
const base = { playing: false, started: false, onPlay: vi.fn(), onToggle: vi.fn() };

describe('ReducedControls con N posiciones', () => {
  it('por defecto son las 2 posiciones de las poses de terceros', () => {
    render(<ReducedControls {...base} pose={1} onPose={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Posición 1' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: 'Posición 2' }).getAttribute('aria-pressed')).toBe('false');
    expect(screen.queryByRole('button', { name: 'Posición 3' })).toBeNull();
  });

  it('numeradas: 4 posiciones con nombre «Posición n de 4» y la elegida marcada', () => {
    const onPose = vi.fn();
    render(<ReducedControls {...base} pose={3} count={4} numbered onPose={onPose} />);
    expect(screen.getByRole('button', { name: 'Posición 3 de 4' }).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'Posición 4 de 4' }));
    expect(onPose).toHaveBeenCalledWith(4);
  });

  it('el botón de reproducir está siempre visible y cambia a Pausar mientras corre', () => {
    const { rerender } = render(<ReducedControls {...base} pose={1} onPose={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Reproducir' })).toBeTruthy();
    rerender(<ReducedControls {...base} playing pose={1} onPose={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Pausar' })).toBeTruthy();
  });
});

import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RestStrip } from './RestStrip.tsx';

beforeEach(() => vi.useFakeTimers({ now: 1_000_000 }));
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('franja de descanso de la hoja', () => {
  it('cuenta hacia atrás desde la hora de término', () => {
    render(<RestStrip endsAt={1_000_000 + 72_000} />);
    expect(screen.getByRole('timer').textContent).toContain('Descanso 1:12');
    act(() => void vi.advanceTimersByTime(2000));
    expect(screen.getByRole('timer').textContent).toContain('Descanso 1:10');
  });

  it('al llegar a 0 anuncia «Descanso terminado» en una región de estado que ya estaba montada', () => {
    render(<RestStrip endsAt={1_000_000 + 2000} />);
    const region = screen.getByRole('status');
    expect(region.textContent).toBe('');
    act(() => void vi.advanceTimersByTime(3000));
    expect(screen.getByRole('status')).toBe(region);
    expect(region.textContent).toBe('Descanso terminado');
    expect(screen.queryByRole('timer')).toBeNull();
  });

  it('sin descanso no anuncia nada y no dibuja la franja', () => {
    render(<RestStrip endsAt={null} />);
    expect(screen.getByRole('status').textContent).toBe('');
    expect(screen.queryByRole('timer')).toBeNull();
  });
});

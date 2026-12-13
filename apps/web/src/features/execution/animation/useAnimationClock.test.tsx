import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useAnimationClock } from './useAnimationClock.ts';

/** Reloj y `requestAnimationFrame` falsos: cada `step(ms)` avanza el reloj y ejecuta el cuadro pendiente. */
function fakeClock() {
  let nowMs = 1000;
  let nextId = 1;
  const pending = new Map<number, () => void>();
  return {
    raf: (cb: (t: number) => void) => {
      const id = nextId++;
      pending.set(id, () => cb(nowMs));
      return id;
    },
    caf: (id: number) => void pending.delete(id),
    now: () => nowMs,
    pendingCount: () => pending.size,
    step(ms: number) {
      nowMs += ms;
      const [id, run] = [...pending][0] ?? [];
      if (id !== undefined) {
        pending.delete(id);
        act(() => run?.());
      }
    },
  };
}

const base = { cycleMs: 3000, active: true, speed: 1 as number };

afterEach(() => vi.restoreAllMocks());

describe('useAnimationClock', () => {
  it('avanza con el tiempo y da la vuelta al ciclo', () => {
    const clock = fakeClock();
    const onFrame = vi.fn();
    renderHook(() => useAnimationClock({ ...base, playing: true, onFrame, ...clock }));
    clock.step(1000);
    expect(onFrame).toHaveBeenLastCalledWith(1000);
    clock.step(2500);
    expect(onFrame).toHaveBeenLastCalledWith(500);
  });

  it('a 0,5× avanza a la mitad', () => {
    const clock = fakeClock();
    const onFrame = vi.fn();
    renderHook(() => useAnimationClock({ ...base, playing: true, speed: 0.5, onFrame, ...clock }));
    clock.step(1000);
    expect(onFrame).toHaveBeenLastCalledWith(500);
  });

  it('pausada no pide ningún cuadro, y al reanudar sigue donde iba', () => {
    const clock = fakeClock();
    const onFrame = vi.fn();
    const { rerender } = renderHook((p: { playing: boolean }) => useAnimationClock({ ...base, playing: p.playing, onFrame, ...clock }), { initialProps: { playing: true } });
    clock.step(800);
    rerender({ playing: false });
    expect(clock.pendingCount()).toBe(0);
    clock.step(5000);
    expect(onFrame).toHaveBeenLastCalledWith(800);
    rerender({ playing: true });
    clock.step(100);
    expect(onFrame).toHaveBeenLastCalledWith(900);
  });

  it('con active=false no pide cuadros', () => {
    const clock = fakeClock();
    renderHook(() => useAnimationClock({ ...base, playing: true, active: false, onFrame: vi.fn(), ...clock }));
    expect(clock.pendingCount()).toBe(0);
  });

  it('con la pestaña oculta se detiene y al volver se reanuda', () => {
    const clock = fakeClock();
    renderHook(() => useAnimationClock({ ...base, playing: true, onFrame: vi.fn(), ...clock }));
    expect(clock.pendingCount()).toBe(1);
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    act(() => void document.dispatchEvent(new Event('visibilitychange')));
    expect(clock.pendingCount()).toBe(0);
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
    act(() => void document.dispatchEvent(new Event('visibilitychange')));
    expect(clock.pendingCount()).toBe(1);
  });

  it('un solo ciclo: al terminar vuelve a 0, avisa y deja de pedir cuadros', () => {
    const clock = fakeClock();
    const onFrame = vi.fn();
    const onCycleEnd = vi.fn();
    renderHook(() => useAnimationClock({ ...base, playing: true, once: true, onFrame, onCycleEnd, ...clock }));
    clock.step(2000);
    expect(onCycleEnd).not.toHaveBeenCalled();
    clock.step(1500);
    expect(onCycleEnd).toHaveBeenCalledTimes(1);
    expect(onFrame).toHaveBeenLastCalledWith(0);
    expect(clock.pendingCount()).toBe(0);
  });

  it('seek fija el instante y lo muestra de inmediato', () => {
    const clock = fakeClock();
    const onFrame = vi.fn();
    const { result } = renderHook(() => useAnimationClock({ ...base, playing: false, onFrame, ...clock }));
    act(() => result.current.seek(1700));
    expect(onFrame).toHaveBeenLastCalledWith(1700);
    expect(result.current.time.current).toBe(1700);
  });

  it('al desmontar cancela el cuadro pendiente', () => {
    const clock = fakeClock();
    const { unmount } = renderHook(() => useAnimationClock({ ...base, playing: true, onFrame: vi.fn(), ...clock }));
    expect(clock.pendingCount()).toBe(1);
    unmount();
    expect(clock.pendingCount()).toBe(0);
  });
});

import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FADE_MS, HOLD_MS, usePoseCycle } from './pose-cycle.ts';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const tick = (ms: number) => act(() => void vi.advanceTimersByTime(ms));

describe('ciclo de poses (D5: 1,6 s + 0,6 s por posición, 4,4 s en total)', () => {
  it('arranca en la posición 1 y alterna pose 1 → fundido → pose 2 → fundido', () => {
    const { result } = renderHook(() => usePoseCycle({ reduced: false, active: true }));
    expect(result.current.pose).toBe(1);
    expect(result.current.playing).toBe(true);
    tick(HOLD_MS);
    expect(result.current.pose).toBe(2); // el chip sigue al destino del fundido
    tick(FADE_MS);
    expect(result.current.showSecond).toBe(true);
    tick(HOLD_MS);
    expect(result.current.pose).toBe(1);
    tick(FADE_MS);
    expect(result.current.showSecond).toBe(false);
  });

  it('a 0,5× el ciclo dura el doble (8,8 s)', () => {
    const { result } = renderHook(() => usePoseCycle({ reduced: false, active: true }));
    act(() => result.current.setSpeed(0.5));
    tick(HOLD_MS * 2 - 1);
    expect(result.current.pose).toBe(1);
    tick(1);
    expect(result.current.pose).toBe(2);
  });

  it('pausar conserva la posición y reanudar sigue desde ahí; reiniciar vuelve a la posición 1', () => {
    const { result } = renderHook(() => usePoseCycle({ reduced: false, active: true }));
    tick(HOLD_MS + FADE_MS);
    act(() => result.current.toggle());
    expect(result.current.playing).toBe(false);
    tick(20_000);
    expect(result.current.showSecond).toBe(true);
    act(() => result.current.toggle());
    expect(result.current.playing).toBe(true);
    act(() => result.current.restart());
    expect(result.current.showSecond).toBe(false);
    expect(result.current.pose).toBe(1);
    expect(result.current.playing).toBe(true);
  });

  it('cambiar la velocidad mantiene la posición', () => {
    const { result } = renderHook(() => usePoseCycle({ reduced: false, active: true }));
    tick(HOLD_MS + FADE_MS);
    act(() => result.current.setSpeed(0.5));
    expect(result.current.showSecond).toBe(true);
  });

  it('con movimiento reducido no arranca sola y el selector cambia de posición al instante', () => {
    const { result } = renderHook(() => usePoseCycle({ reduced: true, active: true }));
    expect(result.current.playing).toBe(false);
    tick(30_000);
    expect(result.current.pose).toBe(1);
    act(() => result.current.choose(2));
    expect(result.current.pose).toBe(2);
    expect(result.current.showSecond).toBe(true);
    act(() => result.current.choose(1));
    expect(result.current.showSecond).toBe(false);
  });

  it('con movimiento reducido «Reproducir» hace un solo ciclo (4,4 s) y se detiene', () => {
    const { result } = renderHook(() => usePoseCycle({ reduced: true, active: true }));
    act(() => result.current.playOnce());
    expect(result.current.playing).toBe(true);
    // Un temporizador por fase: cada avance se hace en su propio paso para que React programe el siguiente.
    tick(HOLD_MS);
    tick(FADE_MS);
    tick(HOLD_MS);
    expect(result.current.playing).toBe(true);
    tick(FADE_MS - 1);
    expect(result.current.playing).toBe(true);
    tick(1);
    expect(result.current.playing).toBe(false);
    expect(result.current.pose).toBe(1);
    tick(30_000);
    expect(result.current.playing).toBe(false);
  });

  it('con la pestaña oculta (active=false) no corre y al volver sigue donde iba', () => {
    const { result, rerender } = renderHook((props: { active: boolean }) => usePoseCycle({ reduced: false, active: props.active }), { initialProps: { active: false } });
    tick(30_000);
    expect(result.current.pose).toBe(1);
    rerender({ active: true });
    tick(HOLD_MS);
    expect(result.current.pose).toBe(2);
  });
});

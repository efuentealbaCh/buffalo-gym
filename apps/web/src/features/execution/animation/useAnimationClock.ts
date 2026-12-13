import { useCallback, useEffect, useRef, useState } from 'react';

type Raf = (callback: (now: number) => void) => number;
type Caf = (handle: number) => void;

interface Options {
  cycleMs: number;
  playing: boolean;
  /** Falso mientras la pestaña de la hoja está oculta o la hoja cerrada: no se pide ningún cuadro. */
  active: boolean;
  /** 0,5 o 1. */
  speed: number;
  /** Un solo ciclo y se detiene (con movimiento reducido, «Reproducir»). */
  once?: boolean;
  /** Se llama con el instante de la animación (ms, módulo `cycleMs`) en cada cuadro. No vuelve a renderizar React. */
  onFrame: (tMs: number) => void;
  /** Terminó el ciclo único: quien llama deja `playing` en falso. */
  onCycleEnd?: () => void;
  /** Inyectables para las pruebas (reloj falso). */
  raf?: Raf;
  caf?: Caf;
  now?: () => number;
}

/**
 * Reloj de la animación (ADR 0016 D2). Pide cuadros solo si `playing && active` y la pestaña del navegador está visible;
 * al pausar, ocultarse o desmontar, cancela el cuadro pendiente. El tiempo se guarda aparte: pausar no reinicia
 * y cambiar la velocidad mantiene la pose.
 */
export function useAnimationClock({ cycleMs, playing, active, speed, once = false, onFrame, onCycleEnd, raf, caf, now }: Options) {
  const [hidden, setHidden] = useState(() => typeof document !== 'undefined' && document.hidden);
  useEffect(() => {
    const onChange = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, []);

  const time = useRef(0);
  const frame = useRef(onFrame);
  const ended = useRef(onCycleEnd);
  frame.current = onFrame;
  ended.current = onCycleEnd;

  const seek = useCallback((tMs: number) => {
    time.current = tMs;
    frame.current(tMs);
  }, []);

  const running = playing && active && !hidden && cycleMs > 0;
  useEffect(() => {
    if (!running) return;
    const request: Raf = raf ?? ((cb) => requestAnimationFrame(cb));
    const cancel: Caf = caf ?? ((h) => cancelAnimationFrame(h));
    const clock = now ?? (() => performance.now());
    let last = clock();
    let handle = 0;
    let stopped = false;
    const tick = () => {
      if (stopped) return;
      const t = clock();
      const next = time.current + (t - last) * speed;
      last = t;
      if (once && next >= cycleMs) {
        time.current = 0;
        frame.current(0);
        ended.current?.();
        return;
      }
      time.current = next % cycleMs;
      frame.current(time.current);
      handle = request(tick);
    };
    handle = request(tick);
    return () => {
      stopped = true;
      cancel(handle);
    };
  }, [running, speed, once, cycleMs, raf, caf, now]);

  return { seek, time };
}

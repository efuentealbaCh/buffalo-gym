import { useCallback, useEffect, useReducer } from 'react';

/** Posición 1 (1,6 s), fundido (0,6 s), posición 2 (1,6 s), fundido (0,6 s): 4,4 s a 1× (UX §3.4). */
export const HOLD_MS = 1600;
export const FADE_MS = 600;
const DURATIONS = [HOLD_MS, FADE_MS, HOLD_MS, FADE_MS] as const;

type Phase = 0 | 1 | 2 | 3;
interface State {
  phase: Phase;
  playing: boolean;
  speed: 0.5 | 1;
  /** Con movimiento reducido, «Reproducir» hace un solo ciclo y se detiene. */
  once: boolean;
}
type Action =
  | { type: 'advance' }
  | { type: 'toggle' }
  | { type: 'restart' }
  | { type: 'speed'; speed: 0.5 | 1 }
  | { type: 'choose'; pose: 1 | 2 }
  | { type: 'once' }
  | { type: 'pause' };

function reduce(state: State, action: Action): State {
  switch (action.type) {
    case 'advance': {
      const next = ((state.phase + 1) % 4) as Phase;
      if (state.once && next === 0) return { ...state, phase: 0, playing: false, once: false };
      return { ...state, phase: next };
    }
    case 'toggle':
      return { ...state, playing: !state.playing };
    case 'restart':
      return { ...state, phase: 0, playing: true, once: false };
    case 'speed':
      return { ...state, speed: action.speed };
    case 'choose':
      return { ...state, phase: action.pose === 2 ? 2 : 0, playing: false, once: false };
    case 'once':
      return { ...state, phase: 0, playing: true, once: true };
    case 'pause':
      return { ...state, playing: false };
  }
}

/**
 * Alternancia de las dos poses con un temporizador. `active` es falso mientras la pestaña está oculta o la
 * hoja cargando: no corre, y al volver sigue donde iba. Con `reduced` no arranca sola.
 */
export function usePoseCycle({ reduced, active }: { reduced: boolean; active: boolean }) {
  const [state, dispatch] = useReducer(reduce, undefined, (): State => ({ phase: 0, playing: !reduced, speed: 1, once: false }));

  useEffect(() => {
    if (reduced) dispatch({ type: 'pause' });
  }, [reduced]);

  useEffect(() => {
    if (!state.playing || !active) return;
    const id = setTimeout(() => dispatch({ type: 'advance' }), DURATIONS[state.phase] / state.speed);
    return () => clearTimeout(id);
  }, [state.playing, state.phase, state.speed, active]);

  return {
    /** La posición que marca el chip: sigue al destino del fundido. */
    pose: (state.phase === 1 || state.phase === 2 ? 2 : 1) as 1 | 2,
    /** La segunda imagen está a la vista (o entrando). */
    showSecond: state.phase === 1 || state.phase === 2,
    /** Hay un fundido en curso (en una pose fija no hay transición). */
    fading: state.phase === 1 || state.phase === 3,
    playing: state.playing,
    once: state.once,
    speed: state.speed,
    fadeMs: FADE_MS / state.speed,
    toggle: useCallback(() => dispatch({ type: 'toggle' }), []),
    restart: useCallback(() => dispatch({ type: 'restart' }), []),
    setSpeed: useCallback((speed: 0.5 | 1) => dispatch({ type: 'speed', speed }), []),
    choose: useCallback((pose: 1 | 2) => dispatch({ type: 'choose', pose }), []),
    playOnce: useCallback(() => dispatch({ type: 'once' }), []),
  };
}

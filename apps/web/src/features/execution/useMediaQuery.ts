import { useCallback, useSyncExternalStore } from 'react';

/** `matchMedia` con suscripción; sin `matchMedia` (jsdom, navegadores muy viejos) vale `fallback`. */
export function useMediaQuery(query: string, fallback = false): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (typeof matchMedia !== 'function') return () => undefined;
      const list = matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => (typeof matchMedia === 'function' ? matchMedia(query).matches : fallback),
    () => fallback,
  );
}

/** `prefers-reduced-motion: reduce`: con él la animación no arranca sola (WCAG 2.2.2 y 2.3.3). */
export function useReducedMotion(): boolean {
  return useMediaQuery('(prefers-reduced-motion: reduce)');
}

/**
 * Busca versiones nuevas del service worker (B5). Sin esto el navegador solo mira al abrir la app, y una PWA
 * que se queda abierta días en el teléfono nunca se enteraba de que había una versión nueva.
 */
export const UPDATE_CHECK_MS = 60 * 60 * 1000;

interface Env {
  isVisible?: () => boolean;
  isOnline?: () => boolean;
  now?: () => number;
}

/** Pregunta cada hora (y al volver a ver la app si ya pasó una hora). Devuelve cómo dejar de preguntar. */
export function watchForUpdates(registration: { update: () => Promise<unknown> }, env: Env = {}): () => void {
  const isVisible = env.isVisible ?? (() => document.visibilityState !== 'hidden');
  const isOnline = env.isOnline ?? (() => navigator.onLine);
  const now = env.now ?? Date.now;
  let last = now();
  const check = () => {
    if (!isVisible() || !isOnline()) return;
    last = now();
    // Un fallo de red no es un error: se vuelve a preguntar en la próxima vuelta.
    void Promise.resolve(registration.update()).catch(() => undefined);
  };
  const timer = setInterval(check, UPDATE_CHECK_MS);
  const onVisible = () => {
    if (now() - last >= UPDATE_CHECK_MS) check();
  };
  document.addEventListener('visibilitychange', onVisible);
  return () => {
    clearInterval(timer);
    document.removeEventListener('visibilitychange', onVisible);
  };
}

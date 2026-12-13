import { registerSW } from 'virtual:pwa-register';
import { pruneStoredMedia } from './prune-media.ts';
import { setUpdateAvailable } from './update.ts';
import { watchForUpdates } from './update-check.ts';

/** Registra el service worker (solo en producción). La actualización se aplica cuando la persona lo pide. */
export function registerServiceWorker() {
  // Retiro de medios (ADR 0015): se poda en segundo plano; un fallo no debe afectar a la app.
  void pruneStoredMedia().catch(() => undefined);
  const update = registerSW({
    onNeedRefresh() {
      setUpdateAvailable(true, () => void update(true));
    },
    onRegisteredSW(_url, registration) {
      if (registration) watchForUpdates(registration);
    },
  });
}

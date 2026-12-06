import { registerSW } from 'virtual:pwa-register';
import { setUpdateAvailable } from './update.ts';

/** Registra el service worker (solo en producción). La actualización se aplica cuando la persona lo pide. */
export function registerServiceWorker() {
  const update = registerSW({
    onNeedRefresh() {
      setUpdateAvailable(true, () => void update(true));
    },
  });
}

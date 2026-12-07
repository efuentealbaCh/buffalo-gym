/**
 * Aviso de instalación de Chrome/Edge (`beforeinstallprompt`). El navegador lo dispara una vez y pronto:
 * se captura al arrancar la app y se guarda hasta que la guía lo use.
 */
import { useSyncExternalStore } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferred: BeforeInstallPromptEvent | null = null;
let attached = false;
const listeners = new Set<() => void>();
const notify = () => {
  for (const listener of listeners) listener();
};

export function captureInstallPrompt(target: Window = window): void {
  if (attached) return;
  attached = true;
  target.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferred = event as BeforeInstallPromptEvent;
    notify();
  });
  target.addEventListener('appinstalled', () => {
    deferred = null;
    notify();
  });
}

export type InstallOutcome = 'accepted' | 'dismissed' | 'failed';

/** Abre el aviso del navegador. Solo se puede usar una vez por evento. */
export async function promptInstall(): Promise<InstallOutcome> {
  const event = deferred;
  if (!event) return 'failed';
  deferred = null;
  notify();
  try {
    await event.prompt();
    return (await event.userChoice).outcome;
  } catch {
    return 'failed';
  }
}

export function useInstallPromptAvailable(): boolean {
  captureInstallPrompt();
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => deferred !== null,
    () => false,
  );
}

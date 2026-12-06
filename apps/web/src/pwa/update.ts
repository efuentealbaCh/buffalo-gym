import { useSyncExternalStore } from 'react';

/** Estado de «hay una versión nueva» del service worker (ADR 0006: `registerType: "prompt"`). Nunca se aplica solo. */
let needRefresh = false;
let apply: (() => void) | null = null;
const listeners = new Set<() => void>();

export function setUpdateAvailable(available: boolean, applyUpdate?: () => void) {
  needRefresh = available;
  apply = applyUpdate ?? apply;
  for (const listener of listeners) listener();
}

export function applyUpdate() {
  apply?.();
}

export function useUpdateAvailable(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => needRefresh,
    () => false,
  );
}

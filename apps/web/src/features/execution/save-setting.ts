import { useSyncExternalStore } from 'react';

/** Ajuste de dispositivo (no se sincroniza ni exige migración, ADR 0015 D3). Por defecto: activado (PC-3). */
export const SAVE_DEMOS_KEY = 'bg.execution.saveDemos';
const CHANGED = 'bg:save-demos';

export function getSaveDemos(): boolean {
  try {
    return localStorage.getItem(SAVE_DEMOS_KEY) !== '0';
  } catch {
    return true;
  }
}

export function setSaveDemos(value: boolean): void {
  try {
    localStorage.setItem(SAVE_DEMOS_KEY, value ? '1' : '0');
  } catch {
    // Sin almacenamiento: el ajuste solo dura mientras la app está abierta.
  }
  window.dispatchEvent(new Event(CHANGED));
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGED, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(CHANGED, onChange);
    window.removeEventListener('storage', onChange);
  };
}

export function useSaveDemos(): [boolean, (value: boolean) => void] {
  return [useSyncExternalStore(subscribe, getSaveDemos, () => true), setSaveDemos];
}

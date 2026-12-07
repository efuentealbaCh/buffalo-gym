/** «Ahora no»: la guía de instalación no vuelve a salir por 30 días. Va en `localStorage`; no es un dato personal. */
export const DISMISS_KEY = 'bg.installGuideDismissedUntil';
export const DISMISS_DAYS = 30;

type ReadStore = Pick<Storage, 'getItem'>;
type WriteStore = Pick<Storage, 'setItem'>;

export function isInstallGuideDismissed(storage: ReadStore, now: Date = new Date()): boolean {
  try {
    const until = Date.parse(storage.getItem(DISMISS_KEY) ?? '');
    return Number.isFinite(until) && now.getTime() <= until;
  } catch {
    return false;
  }
}

export function dismissInstallGuide(storage: WriteStore, now: Date = new Date()): void {
  try {
    storage.setItem(DISMISS_KEY, new Date(now.getTime() + DISMISS_DAYS * 86_400_000).toISOString());
  } catch {
    // Sin almacenamiento: el aviso puede volver a salir en la próxima visita.
  }
}

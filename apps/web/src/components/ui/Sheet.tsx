import { Dialog } from '@base-ui/react/dialog';
import type { ReactNode } from 'react';

/**
 * Base UI aplica `finalFocus` al desmontar la hoja, es decir, al terminar su animación de salida, y con un destino
 * explícito ignora dónde está el foco. Si en ese intervalo quien navega ya lo llevó a otro control, se respeta (WCAG 2.4.3).
 */
function respectingMovedFocus(finalFocus: () => HTMLElement | null) {
  return () => {
    const active = document.activeElement;
    if (active instanceof HTMLElement && active !== document.body && !active.closest('[role="dialog"]')) return active;
    return finalFocus();
  };
}

/**
 * Hoja modal: foco atrapado, Esc cierra, fondo inerte y devuelve el foco a quien la abrió (Base UI).
 * Los errores propios de la hoja se muestran dentro, con `role="alert"`; la hoja no se cierra.
 */
export function Sheet({
  open,
  onOpenChange,
  title,
  description,
  children,
  finalFocus,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  /** A dónde va el foco al cerrar, si quien abrió la hoja ya no existe (por ejemplo, se eliminó). */
  finalFocus?: () => HTMLElement | null;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="sheet-backdrop" />
        <Dialog.Popup className="sheet" {...(finalFocus ? { finalFocus: respectingMovedFocus(finalFocus) } : {})}>
          <Dialog.Title render={<h2 />}>{title}</Dialog.Title>
          {description ? <Dialog.Description className="muted">{description}</Dialog.Description> : null}
          {children}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

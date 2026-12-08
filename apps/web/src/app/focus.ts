/**
 * Foco tras quitar o cambiar lo que lo tenía (WCAG 2.4.3): sin esto el foco cae en <body> y quien navega con
 * teclado o lector de pantalla vuelve a empezar desde arriba. Los destinos llevan `tabIndex={-1}`.
 */
export function focusById(id: string): void {
  document.getElementById(id)?.focus({ preventScroll: true });
}

/** El título de la pantalla (`PageTitle`, el único `h1`). */
export function focusPageTitle(): void {
  document.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
}

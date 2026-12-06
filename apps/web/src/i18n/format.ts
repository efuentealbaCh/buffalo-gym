const TZ = 'America/Santiago';
const dateParts = new Intl.DateTimeFormat('es-CL', { timeZone: TZ, day: '2-digit', month: '2-digit', year: 'numeric' });

/** `dd-mm-aaaa` en hora de Santiago (se guarda en UTC y se muestra en `America/Santiago`, NF-05). */
export function formatDate(iso: string): string {
  const parts = Object.fromEntries(dateParts.formatToParts(new Date(iso)).map((p) => [p.type, p.value]));
  return `${parts.day}-${parts.month}-${parts.year}`;
}

/** Enteros con punto de miles (`1.000`): `Intl` de es-CL no agrupa los de 4 cifras. */
export function formatCount(n: number): string {
  return String(Math.trunc(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

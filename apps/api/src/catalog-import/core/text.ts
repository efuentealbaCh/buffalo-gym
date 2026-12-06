import { normalizeText } from '@app/shared';

/** Slug en minusculas ASCII con guiones: `Barbell bench press` -> `barbell-bench-press`. */
export function slugify(text: string): string {
  return normalizeText(text)
    .replace(/['’`]/gu, '')
    .replace(/[^a-z0-9]+/gu, '-')
    .replace(/^-+|-+$/gu, '');
}

/** Lista separada por `|`: recorta, quita vacios y repetidos, conserva el orden. */
export function splitList(cell: string): string[] {
  const out: string[] = [];
  for (const part of cell.split('|')) {
    const value = part.trim();
    if (value !== '' && !out.includes(value)) out.push(value);
  }
  return out;
}

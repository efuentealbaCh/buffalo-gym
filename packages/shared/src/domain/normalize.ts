/**
 * Búsqueda sin tildes (ADR 0006): NFD, sin diacríticos, en minúsculas y con
 * espacios colapsados. Se usa para las claves de búsqueda del catálogo local.
 */
export function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/\s+/gu, ' ')
    .trim();
}

/**
 * Indica si todas las palabras de la consulta aparecen en alguno de los campos
 * (nombre, alias, etc.), sin importar tildes, mayúsculas ni orden.
 * Una consulta vacía coincide con todo.
 */
export function matchesQuery(query: string, fields: readonly string[]): boolean {
  const tokens = normalizeText(query).split(' ').filter(Boolean);
  if (tokens.length === 0) return true;
  const haystack = fields.map(normalizeText).join(' ');
  return tokens.every((token) => haystack.includes(token));
}

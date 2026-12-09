import { createHash } from 'node:crypto';

/** Espacio de nombres de los ids de la demo: cambiarlo crearia datos nuevos junto a los viejos. */
const NAMESPACE = 'buffalo-gym:seed-demo:v1';

/**
 * UUID fijo (version 5, derivado de SHA-1) para una clave de la demo, por ejemplo `workout:ana:3`.
 * La misma clave da siempre el mismo id, asi un `seed:demo` repetido encuentra las filas en vez de crear otras.
 */
export function demoId(key: string): string {
  const bytes = createHash('sha1').update(`${NAMESPACE}:${key}`).digest().subarray(0, 16);
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x50; // version 5
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80; // variante RFC 4122
  const hex = bytes.toString('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

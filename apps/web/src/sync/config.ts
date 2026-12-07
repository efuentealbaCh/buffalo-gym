/** Constantes del motor de sincronización (ADR 0006, ADR 0003: vigilancia del cómputo de Neon). */
export const SYNC_CONFIG = {
  /** Espera tras una escritura antes de sincronizar: agrupa varias en un ciclo. */
  writeDebounceMs: 2_000,
  /** Separación mínima entre ciclos disparados por escrituras. */
  minCycleGapMs: 10_000,
  /** Ciclo periódico mientras la app está visible. */
  periodicMs: 5 * 60_000,
  /** Backoff exponencial tras un fallo: base y tope. */
  backoffBaseMs: 5_000,
  backoffMaxMs: 5 * 60_000,
  /** Tiempo máximo de cada petición. */
  requestTimeoutMs: 90_000,
  /** Días sin sincronizar con cambios pendientes que activan el aviso (CA-31). */
  staleDays: 7,
  /** Margen bajo el tope de 1 MB del servidor (`MAX_PUSH_BYTES`). */
  pushBytesBudget: 900_000,
  /** Vueltas máximas de un ciclo, para no girar sin fin si el servidor no avanza. */
  maxPages: 200,
} as const;

/** Espera del reintento número `failures` (1 = primer fallo). */
export function backoffDelay(failures: number): number {
  const exp = SYNC_CONFIG.backoffBaseMs * 2 ** Math.max(0, failures - 1);
  return Math.min(SYNC_CONFIG.backoffMaxMs, exp);
}

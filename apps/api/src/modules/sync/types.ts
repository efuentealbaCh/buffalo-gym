import type { SyncRejectCode } from '@app/shared';
import type { AppConfig } from '../../config/env.ts';
import type { Queryable } from '../../auth/queryable.ts';

/** Contexto de una mutacion: la transaccion del lote, la persona de la sesion y el reloj del servidor. */
export interface SyncContext {
  tx: Queryable;
  userId: string;
  /** Hora del servidor (inyectable en pruebas). */
  now: Date;
  limits: AppConfig['limits'];
  /** Topes de volumen por persona (S-03). */
  volume: AppConfig['volume'];
}

/** `applied`: se escribio. `stale`: una escritura mas nueva o una lapida ya mandaba. */
export type ApplyOutcome = 'applied' | 'stale';

/** Rechazo esperado de una mutacion (no aborta el lote). */
export class SyncReject extends Error {
  readonly code: SyncRejectCode;
  readonly details: Record<string, unknown> | undefined;

  constructor(code: SyncRejectCode, details?: Record<string, unknown>) {
    super(code);
    this.code = code;
    this.details = details;
  }
}

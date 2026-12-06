/**
 * Códigos de error estables del contrato de API (docs/architecture.md, «Contrato de API»).
 * Los clientes se guían por `code`; el `message` es para personas y no revela detalles internos.
 */
import { z } from 'zod';

/** Código → HTTP. `PARENT_NOT_FOUND` y `LIMIT_EXCEEDED` solo aparecen como rechazo dentro de /sync/push. */
export const ERROR_HTTP_STATUS = {
  // Comunes
  VALIDATION_FAILED: 400,
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  ORIGIN_NOT_ALLOWED: 403,
  PASSWORD_CHANGE_REQUIRED: 403,
  NOT_FOUND: 404,
  PAYLOAD_TOO_LARGE: 413,
  RATE_LIMITED: 429,
  INTERNAL: 500,
  // Ingreso y cuenta
  SETUP_ALREADY_DONE: 409,
  SETUP_CODE_INVALID: 403,
  LEGAL_ACCEPTANCE_REQUIRED: 400,
  INVITATION_INVALID: 400,
  INVITATION_USED: 409,
  INVITATION_EXPIRED: 410,
  INVITATION_REVOKED: 410,
  ACCOUNT_LIMIT_REACHED: 409,
  USERNAME_TAKEN: 409,
  INVALID_CREDENTIALS: 401,
  ACCOUNT_DISABLED: 403,
  DEVICE_LIMIT_REACHED: 409,
  LEGAL_VERSION_MISMATCH: 409,
  OWNER_TRANSFER_REQUIRED: 409,
  // Dispositivos
  CANNOT_REMOVE_CURRENT_DEVICE: 409,
  // Administración
  ACCOUNT_NOT_DISABLED: 409,
  INVITATION_LIMIT_REACHED: 409,
  // Sincronización y conexiones
  EXERCISE_NOT_FOUND: 400,
  PARENT_NOT_FOUND: 400,
  LIMIT_EXCEEDED: 400,
  CONNECTION_EXISTS: 409,
} as const;

export type ErrorCode = keyof typeof ERROR_HTTP_STATUS;
export const ERROR_CODES = Object.keys(ERROR_HTTP_STATUS) as ErrorCode[];
export const errorCodeSchema = z.enum(ERROR_CODES as [ErrorCode, ...ErrorCode[]]);

/** `POST /admin/users/:id/transfer-ownership` responde ACCOUNT_DISABLED con 409; en el ingreso es 403. */
export const TRANSFER_TARGET_DISABLED_STATUS = 409;

/** Códigos con que /sync/push rechaza una mutación (`status: "rejected"`). */
export const SYNC_REJECT_CODES = [
  'VALIDATION_FAILED',
  'NOT_FOUND',
  'PARENT_NOT_FOUND',
  'EXERCISE_NOT_FOUND',
  'LIMIT_EXCEEDED',
] as const satisfies readonly ErrorCode[];
export type SyncRejectCode = (typeof SYNC_REJECT_CODES)[number];
export const syncRejectCodeSchema = z.enum(SYNC_REJECT_CODES);

/** Sobre de error de toda respuesta no exitosa. `details.fieldErrors` acompaña a VALIDATION_FAILED. */
export const errorResponseSchema = z.object({
  error: z.object({
    code: errorCodeSchema,
    message: z.string(),
    details: z.record(z.string(), z.unknown()).optional(),
  }),
});
export type ErrorResponse = z.infer<typeof errorResponseSchema>;

import { describe, expect, it } from 'vitest';
import {
  ERROR_CODES,
  ERROR_HTTP_STATUS,
  TRANSFER_TARGET_DISABLED_STATUS,
  errorResponseSchema,
  errorCodeSchema,
  syncRejectCodeSchema,
} from './errors.ts';

describe('códigos de error del contrato', () => {
  it('incluye los errores comunes con su HTTP', () => {
    expect(ERROR_HTTP_STATUS).toMatchObject({
      VALIDATION_FAILED: 400,
      UNAUTHENTICATED: 401,
      FORBIDDEN: 403,
      ORIGIN_NOT_ALLOWED: 403,
      PASSWORD_CHANGE_REQUIRED: 403,
      NOT_FOUND: 404,
      PAYLOAD_TOO_LARGE: 413,
      RATE_LIMITED: 429,
      INTERNAL: 500,
    });
  });

  it('incluye los errores específicos de cada ruta con su HTTP', () => {
    expect(ERROR_HTTP_STATUS).toMatchObject({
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
      CANNOT_REMOVE_CURRENT_DEVICE: 409,
      ACCOUNT_NOT_DISABLED: 409,
      INVITATION_LIMIT_REACHED: 409,
      CONNECTION_EXISTS: 409,
      EXERCISE_NOT_FOUND: 400,
    });
    // transfer-ownership responde ACCOUNT_DISABLED con 409 (contrato)
    expect(TRANSFER_TARGET_DISABLED_STATUS).toBe(409);
  });

  it('incluye los códigos de rechazo de sync', () => {
    for (const code of ['VALIDATION_FAILED', 'NOT_FOUND', 'PARENT_NOT_FOUND', 'EXERCISE_NOT_FOUND', 'LIMIT_EXCEEDED']) {
      expect(syncRejectCodeSchema.safeParse(code).success).toBe(true);
      expect(ERROR_CODES).toContain(code);
    }
    expect(syncRejectCodeSchema.safeParse('INTERNAL').success).toBe(false);
  });

  it('cada código tiene un HTTP de error y no hay códigos repetidos', () => {
    expect(new Set(ERROR_CODES).size).toBe(ERROR_CODES.length);
    for (const code of ERROR_CODES) {
      const status = ERROR_HTTP_STATUS[code];
      expect(status).toBeGreaterThanOrEqual(400);
      expect(status).toBeLessThan(600);
    }
    expect(errorCodeSchema.safeParse('NOPE').success).toBe(false);
  });

  it('el sobre de error lleva código, mensaje y detalles opcionales', () => {
    const parsed = errorResponseSchema.parse({
      error: { code: 'VALIDATION_FAILED', message: 'Datos inválidos', details: { fieldErrors: { username: ['x'] } } },
    });
    expect(parsed.error.code).toBe('VALIDATION_FAILED');
    expect(errorResponseSchema.safeParse({ error: { code: 'NOPE', message: 'x' } }).success).toBe(false);
  });
});

import { ERROR_HTTP_STATUS, type ErrorCode, type ErrorResponse } from '@app/shared';
import type { ErrorRequestHandler } from 'express';
import type { Logger } from 'pino';
import type { ZodType } from 'zod';

/** Textos controlados para personas (docs/ux/textos/errores-api.md). Nunca llevan detalles internos. */
const MESSAGES: Partial<Record<ErrorCode, string>> = {
  VALIDATION_FAILED: 'Revisa los datos marcados en rojo.',
  UNAUTHENTICATED: 'Tu sesión terminó. Ingresa de nuevo para seguir.',
  FORBIDDEN: 'No tienes permiso para hacer esto.',
  ORIGIN_NOT_ALLOWED: 'No pudimos verificar la solicitud. Recarga la página e intenta de nuevo.',
  PASSWORD_CHANGE_REQUIRED: 'Antes de seguir, cambia tu contraseña.',
  NOT_FOUND: 'No encontramos eso. Quizá ya no existe.',
  PAYLOAD_TOO_LARGE: 'Son demasiados datos para enviar de una vez. Intenta de nuevo; no se perdió nada.',
  RATE_LIMITED: 'Hiciste muchas solicitudes seguidas. Espera un momento y vuelve a probar.',
  INTERNAL: 'Algo salió mal de nuestro lado. Tus datos siguen en este teléfono. Intenta de nuevo en un rato.',
  SETUP_ALREADY_DONE: 'Esta instalación ya tiene dueño. Ingresa con tu cuenta.',
  SETUP_CODE_INVALID: 'El código de instalación no es válido. Revísalo con quien administra el servidor.',
  LEGAL_ACCEPTANCE_REQUIRED: 'Acepta los términos y la política de privacidad para continuar.',
  INVITATION_INVALID: 'Esta invitación no es válida. Revisa que copiaste el enlace completo o pide otra.',
  INVITATION_USED: 'Esta invitación ya se usó. Pide otra a quien te invitó.',
  INVITATION_EXPIRED: 'Esta invitación caducó. Pide una nueva.',
  INVITATION_REVOKED: 'Esta invitación fue retirada. Pregúntale a quien te invitó.',
  INVITATION_LIMIT_REACHED: 'Ya tienes el máximo de invitaciones pendientes. Espera a que las usen o cancela alguna.',
  ACCOUNT_LIMIT_REACHED: 'Se alcanzó el máximo de cuentas. Avisa a quien te invitó.',
  USERNAME_TAKEN: 'Ese nombre de usuario ya existe. Prueba con otro.',
  INVALID_CREDENTIALS: 'Usuario o contraseña incorrectos.',
  ACCOUNT_DISABLED: 'Tu cuenta está desactivada. Pregúntale a quien administra Buffalo Gym.',
  ACCOUNT_NOT_DISABLED: 'Para borrar una cuenta, primero hay que desactivarla.',
  DEVICE_LIMIT_REACHED: 'Esta cuenta ya tiene el máximo de dispositivos. Quita uno en Mis dispositivos.',
  LEGAL_VERSION_MISMATCH: 'Los términos cambiaron mientras los leías. Revísalos y acéptalos de nuevo.',
  CONNECTION_EXISTS: 'Ya tienes una conexión con esa persona.',
  EXERCISE_NOT_FOUND: 'Ese ejercicio ya no está en el catálogo.',
  OWNER_TRANSFER_REQUIRED: 'Antes de borrar tu cuenta, traspasa el rol de dueño.',
};

export interface ApiErrorOptions {
  details?: Record<string, unknown>;
  /** Para los pocos casos donde el HTTP difiere del de la tabla (p. ej. ACCOUNT_DISABLED en traspaso). */
  status?: number;
  retryAfterSeconds?: number;
}

/** Error esperado del contrato: lleva un codigo estable; el mensaje sale de la tabla de textos. */
export class ApiError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  readonly details: Record<string, unknown> | undefined;
  readonly retryAfterSeconds: number | undefined;

  constructor(code: ErrorCode, options: ApiErrorOptions = {}) {
    super(code);
    this.code = code;
    this.status = options.status ?? ERROR_HTTP_STATUS[code];
    this.details = options.details;
    this.retryAfterSeconds = options.retryAfterSeconds;
  }
}

export function errorBody(code: ErrorCode, details?: Record<string, unknown>): ErrorResponse {
  const message = MESSAGES[code] ?? MESSAGES.INTERNAL ?? '';
  return { error: details ? { code, message, details } : { code, message } };
}

/** Valida un cuerpo externo con el esquema del contrato; los errores salen por campo, sin eco de valores. */
export function parseBody<T>(schema: ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (result.success) return result.data;
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of result.error.issues) {
    const key = issue.path.map(String).join('.') || '_';
    (fieldErrors[key] ??= []).push(issue.message);
  }
  throw new ApiError('VALIDATION_FAILED', { details: { fieldErrors } });
}

interface BodyParserError {
  type: string;
}
function bodyParserType(err: unknown): string | undefined {
  if (typeof err === 'object' && err !== null && 'type' in err && typeof (err as BodyParserError).type === 'string') {
    return (err as BodyParserError).type;
  }
  return undefined;
}

/** Ultimo middleware: nada de trazas ni mensajes internos en la respuesta. */
export function errorHandler(logger: Logger): ErrorRequestHandler {
  return (err, req, res, next) => {
    if (res.headersSent) {
      next(err);
      return;
    }
    let apiError: ApiError;
    if (err instanceof ApiError) {
      apiError = err;
    } else {
      const type = bodyParserType(err);
      if (type === 'entity.too.large') apiError = new ApiError('PAYLOAD_TOO_LARGE');
      else if (type?.startsWith('entity.') || type === 'encoding.unsupported' || type === 'charset.unsupported') {
        apiError = new ApiError('VALIDATION_FAILED');
      } else {
        const log = (req as { log?: Logger }).log ?? logger;
        // Solo tipo, mensaje y traza: los errores de la base pueden traer `parameters` con valores de la consulta.
        const e = err instanceof Error ? err : new Error(String(err));
        log.error({ error: { type: e.name, message: e.message, stack: e.stack } }, 'unhandled error');
        apiError = new ApiError('INTERNAL');
      }
    }
    if (apiError.retryAfterSeconds !== undefined) res.setHeader('Retry-After', String(apiError.retryAfterSeconds));
    res.status(apiError.status).json(errorBody(apiError.code, apiError.details));
  };
}

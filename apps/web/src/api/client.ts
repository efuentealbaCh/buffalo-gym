/**
 * Cliente tipado de la API (`/api`, mismo origen, cookie `bg_session`). Valida cada respuesta con los
 * esquemas de `@app/shared`. Habla con la API real; el `fetch` del mock solo se inyecta en pruebas y E2E
 * (ver `main.tsx`).
 */
import {
  type ErrorCode,
  adminSettingsResponseSchema,
  adminUserListResponseSchema,
  authSessionResponseSchema,
  type PutSharingRequest,
  compareConsistencyResponseSchema,
  compareExerciseResponseSchema,
  connectionListResponseSchema,
  connectionResponseSchema,
  putSharingResponseSchema,
  catalogResponseSchema,
  authStatusResponseSchema,
  deleteAccountRequestSchema,
  deviceListResponseSchema,
  patchDeviceResponseSchema,
  pullResponseSchema,
  pushResponseSchema,
  sharingLogResponseSchema,
  validateInvitationResponseSchema,
  type PatchDeviceRequest,
  type PushRequest,
  changePasswordRequestSchema,
  confirmPasswordRequestSchema,
  createInvitationResponseSchema,
  errorResponseSchema,
  invitationListResponseSchema,
  legalAcceptRequestSchema,
  loginRequestSchema,
  meResponseSchema,
  patchAdminSettingsResponseSchema,
  registerRequestSchema,
  resetPasswordResponseSchema,
  setupRequestSchema,
} from '@app/shared';
import { z } from 'zod';

export type ApiErrorCode = ErrorCode | 'NETWORK' | 'INVALID_RESPONSE';

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number;
  readonly details: Record<string, unknown> | undefined;
  /** Segundos de espera de un 429. */
  readonly retryAfter: number | undefined;

  constructor(code: ApiErrorCode, status: number, details?: Record<string, unknown>, retryAfter?: number) {
    super(code);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.details = details;
    this.retryAfter = retryAfter;
  }
}

export interface ApiClientOptions {
  fetch?: typeof fetch;
  baseUrl?: string;
  /** Se llama con un 401 UNAUTHENTICATED (sesión caída), no con INVALID_CREDENTIALS. */
  onUnauthenticated?: () => void;
}

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

type Body = z.input<typeof setupRequestSchema> | object;

export function createApiClient(options: ApiClientOptions = {}) {
  const baseUrl = options.baseUrl ?? '/api';
  const doFetch = options.fetch ?? ((...args: Parameters<typeof fetch>) => fetch(...args));

  async function request<S extends z.ZodType>(
    method: string,
    path: string,
    schema: S | null,
    body?: Body,
    extra: { headers?: Record<string, string>; allowNotModified?: boolean; signal?: AbortSignal | undefined } = {},
  ): Promise<z.output<S>> {
    const headers: Record<string, string> = { ...extra.headers };
    const init: RequestInit = { method, credentials: 'same-origin', headers };
    // Guardia CSRF de la API (ADR 0004): todo método no seguro lleva `Content-Type: application/json`,
    // aunque no tenga cuerpo. El navegador pone `Origin` solo en las peticiones del mismo origen.
    if (!SAFE_METHODS.has(method) || body !== undefined) headers['Content-Type'] = 'application/json';
    if (body !== undefined) init.body = JSON.stringify(body);
    if (extra.signal) init.signal = extra.signal;

    let response: Response;
    try {
      response = await doFetch(`${baseUrl}${path}`, init);
    } catch {
      throw new ApiError('NETWORK', 0);
    }

    if (response.status === 304 && extra.allowNotModified) return undefined as z.output<S>;
    if (!response.ok) {
      const parsed = errorResponseSchema.safeParse(await response.json().catch(() => null));
      if (!parsed.success) throw new ApiError('INTERNAL', response.status);
      const retry = Number(response.headers.get('Retry-After'));
      const err = new ApiError(
        parsed.data.error.code,
        response.status,
        parsed.data.error.details,
        Number.isFinite(retry) && retry > 0 ? retry : undefined,
      );
      if (err.code === 'UNAUTHENTICATED') options.onUnauthenticated?.();
      throw err;
    }

    if (schema === null || response.status === 204) return undefined as z.output<S>;
    const parsed = schema.safeParse(await response.json().catch(() => null));
    if (!parsed.success) throw new ApiError('INVALID_RESPONSE', response.status);
    return parsed.data;
  }

  const validId = (id: string) => encodeURIComponent(id);

  return {
    auth: {
      status: () => request('GET', '/auth/status', authStatusResponseSchema),
      setup: (req: z.input<typeof setupRequestSchema>) => request('POST', '/auth/setup', authSessionResponseSchema, req),
      register: (req: z.input<typeof registerRequestSchema>) => request('POST', '/auth/register', authSessionResponseSchema, req),
      login: (req: z.input<typeof loginRequestSchema>) => request('POST', '/auth/login', authSessionResponseSchema, req),
      logout: () => request('POST', '/auth/logout', null),
    },
    me: {
      get: () => request('GET', '/me', meResponseSchema),
      changePassword: (req: z.input<typeof changePasswordRequestSchema>) => request('POST', '/me/password', null, req),
      acceptLegal: (req: z.input<typeof legalAcceptRequestSchema>) => request('POST', '/me/legal/accept', null, req),
      /** Borra la cuenta y todo lo suyo (CA-37). Pide la contraseña. */
      delete: (req: z.input<typeof deleteAccountRequestSchema>) => request('DELETE', '/me', null, req),
      /** Registro de lo compartido (CA-59); solo con conexión. */
      sharingLog: () => request('GET', '/me/sharing-log', sharingLogResponseSchema),
    },
    sync: {
      /** `signal` corta la petición (timeout de 90 s del motor). */
      push: (req: PushRequest, signal?: AbortSignal) => request('POST', '/sync/push', pushResponseSchema, req, { signal }),
      pull: (query: { cursor: number; limit?: number; pending?: number }, signal?: AbortSignal) => {
        const params = new URLSearchParams({ cursor: String(query.cursor) });
        if (query.limit !== undefined) params.set('limit', String(query.limit));
        if (query.pending !== undefined) params.set('pending', String(query.pending));
        return request('GET', `/sync/pull?${params}`, pullResponseSchema, undefined, { signal });
      },
    },
    connections: {
      list: () => request('GET', '/connections', connectionListResponseSchema),
      create: (username: string) => request('POST', '/connections', connectionResponseSchema, { username }),
      accept: (id: string) => request('POST', `/connections/${validId(id)}/accept`, connectionResponseSchema),
      /** Rechazar, cancelar o revocar. */
      remove: (id: string) => request('DELETE', `/connections/${validId(id)}`, null),
      putSharing: (id: string, req: PutSharingRequest) => request('PUT', `/connections/${validId(id)}/sharing`, putSharingResponseSchema, req),
      ackNotices: (ids: number[]) => request('POST', '/connections/notices/ack', null, { ids }),
    },
    /** Datos de otra persona: solo en línea y nunca se guardan en el dispositivo (ADR 0009). */
    compare: {
      exercise: (connectionId: string, exerciseId: string) =>
        request('GET', `/compare/${validId(connectionId)}/exercises/${validId(exerciseId)}`, compareExerciseResponseSchema),
      consistency: (connectionId: string) => request('GET', `/compare/${validId(connectionId)}/consistency`, compareConsistencyResponseSchema),
    },
    devices: {
      list: () => request('GET', '/devices', deviceListResponseSchema),
      patch: (id: string, req: PatchDeviceRequest) => request('PATCH', `/devices/${validId(id)}`, patchDeviceResponseSchema, req),
      remove: (id: string) => request('DELETE', `/devices/${validId(id)}`, null),
    },
    catalog: {
      /** Catálogo común. Con la versión local envía `If-None-Match`: `undefined` = sin cambios (304). 404 = aún no hay catálogo. */
      get: (knownVersion?: number) =>
        request('GET', '/catalog', catalogResponseSchema, undefined, {
          allowNotModified: true,
          ...(knownVersion ? { headers: { 'If-None-Match': `"${knownVersion}"` } } : {}),
        }) as Promise<z.output<typeof catalogResponseSchema> | undefined>,
    },
    admin: {
      users: () => request('GET', '/admin/users', adminUserListResponseSchema),
      settings: () => request('GET', '/admin/settings', adminSettingsResponseSchema),
      setMaxAccounts: (maxAccounts: number) =>
        request('PATCH', '/admin/settings', patchAdminSettingsResponseSchema, { maxAccounts }),
      /** Exige la contraseña del dueño (`confirmPasswordRequest`), igual que traspasar o borrar la cuenta. */
      resetPassword: (id: string, req: z.input<typeof confirmPasswordRequestSchema>) =>
        request('POST', `/admin/users/${validId(id)}/reset-password`, resetPasswordResponseSchema, req),
      deactivate: (id: string) => request('POST', `/admin/users/${validId(id)}/deactivate`, null),
      reactivate: (id: string) => request('POST', `/admin/users/${validId(id)}/reactivate`, null),
      transferOwnership: (id: string, req: z.input<typeof confirmPasswordRequestSchema>) =>
        request('POST', `/admin/users/${validId(id)}/transfer-ownership`, null, req),
    },
    invitations: {
      list: () => request('GET', '/invitations', invitationListResponseSchema),
      create: () => request('POST', '/invitations', createInvitationResponseSchema, {}),
      revoke: (id: string) => request('DELETE', `/invitations/${validId(id)}`, null),
      /** Comprueba una invitación antes de registrar, sin consumirla (público). */
      validate: (invitationCode: string) =>
        request('POST', '/auth/invitations/validate', validateInvitationResponseSchema, { invitationCode }),
    },
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;

import { describe, expect, it, vi } from 'vitest';
import { ApiError, createApiClient } from './client.ts';
import { apiErrorMessage } from './errors.ts';

const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...headers } });

const USER = { id: '0b0f3a3e-5f4b-4a7e-9d51-1f3c2b7c9a10', username: 'ana', displayName: 'Ana', role: 'member', mustChangePassword: false };
const DEVICE = '2f6c1c3a-8d0e-4c1e-8a64-0d1c5b8f2e11';

describe('cliente de API', () => {
  it('envía JSON con la cookie del mismo origen y valida la respuesta con el esquema compartido', async () => {
    const fetchMock = vi.fn(async () => json(200, { user: USER, deviceId: DEVICE }));
    const api = createApiClient({ fetch: fetchMock });
    const result = await api.auth.login({ username: 'ana', password: 'x', device: { formFactor: 'phone', os: 'android', appMode: 'browser' } });
    expect(result.user.username).toBe('ana');
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('/api/auth/login');
    expect(init.method).toBe('POST');
    expect(init.credentials).toBe('same-origin');
    expect((init.headers as Record<string, string>)['Content-Type']).toBe('application/json');
  });

  it('convierte el sobre de error en ApiError con code, status y details', async () => {
    const api = createApiClient({
      fetch: async () => json(400, { error: { code: 'VALIDATION_FAILED', message: 'bad', details: { fieldErrors: { username: ['x'] } } } }),
    });
    const err = await api.auth.status().catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ code: 'VALIDATION_FAILED', status: 400, details: { fieldErrors: { username: ['x'] } } });
  });

  it('lee Retry-After en un 429', async () => {
    const api = createApiClient({
      fetch: async () => json(429, { error: { code: 'RATE_LIMITED', message: 'slow' } }, { 'Retry-After': '30' }),
    });
    const err = (await api.auth.status().catch((e: unknown) => e)) as ApiError;
    expect(err.retryAfter).toBe(30);
    expect(apiErrorMessage(err)).toBe('Hiciste muchas solicitudes seguidas. Espera 30 segundos y vuelve a probar.');
  });

  it('usa singular con 1 segundo', () => {
    expect(apiErrorMessage(new ApiError('RATE_LIMITED', 429, undefined, 1))).toContain('Espera 1 segundo y');
  });

  it('avisa onUnauthenticated en un 401 UNAUTHENTICATED', async () => {
    const onUnauthenticated = vi.fn();
    const api = createApiClient({
      fetch: async () => json(401, { error: { code: 'UNAUTHENTICATED', message: 'no' } }),
      onUnauthenticated,
    });
    await expect(api.me.get()).rejects.toMatchObject({ code: 'UNAUTHENTICATED' });
    expect(onUnauthenticated).toHaveBeenCalledOnce();
  });

  it('no avisa onUnauthenticated con INVALID_CREDENTIALS (también es 401)', async () => {
    const onUnauthenticated = vi.fn();
    const api = createApiClient({
      fetch: async () => json(401, { error: { code: 'INVALID_CREDENTIALS', message: 'no' } }),
      onUnauthenticated,
    });
    await expect(api.auth.login({ username: 'ana', password: 'x', device: { formFactor: 'phone', os: 'android', appMode: 'browser' } })).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS' });
    expect(onUnauthenticated).not.toHaveBeenCalled();
  });

  it('un fallo de red es ApiError NETWORK con el texto genérico', async () => {
    const api = createApiClient({ fetch: async () => Promise.reject(new TypeError('Failed to fetch')) });
    const err = (await api.auth.status().catch((e: unknown) => e)) as ApiError;
    expect(err.code).toBe('NETWORK');
    expect(apiErrorMessage(err)).toBe('Algo salió mal de nuestro lado. Tus datos siguen en este teléfono. Intenta de nuevo en un rato.');
  });

  it('una respuesta que no cumple el contrato es INVALID_RESPONSE', async () => {
    const api = createApiClient({ fetch: async () => json(200, { setupRequired: 'si' }) });
    await expect(api.auth.status()).rejects.toMatchObject({ code: 'INVALID_RESPONSE' });
  });

  it('un 204 devuelve undefined', async () => {
    const api = createApiClient({ fetch: async () => new Response(null, { status: 204 }) });
    await expect(api.auth.logout()).resolves.toBeUndefined();
  });

  it('un 500 sin sobre de error es INTERNAL', async () => {
    const api = createApiClient({ fetch: async () => new Response('<html>', { status: 500 }) });
    await expect(api.auth.status()).rejects.toMatchObject({ code: 'INTERNAL', status: 500 });
  });
});

import { describe, expect, it, vi } from 'vitest';
import { ApiError, createApiClient } from './client.ts';
import { apiErrorMessage, fieldErrors, formatWait } from './errors.ts';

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

  it('todo método no seguro envía Content-Type JSON aunque no tenga cuerpo (guardia CSRF de la API)', async () => {
    const fetchMock = vi.fn(async () => new Response(null, { status: 204 }));
    const api = createApiClient({ fetch: fetchMock });
    await api.auth.logout();
    await api.admin.deactivate('u1');
    await api.invitations.revoke('i1');
    await api.admin.resetPassword('u1', { password: 'clave-larga-1' }).catch(() => undefined);
    for (const [, init] of fetchMock.mock.calls as unknown as [string, RequestInit][]) {
      expect((init.headers as Record<string, string>)['Content-Type']).toBe('application/json');
    }
    const [, logout] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(logout.body).toBeUndefined();
  });

  it('restablecer la clave de otra persona envía la clave del dueño en el cuerpo', async () => {
    const fetchMock = vi.fn(async () => Response.json({ temporaryPassword: 'tmp-abc12345' }));
    const api = createApiClient({ fetch: fetchMock });
    await api.admin.resetPassword('u1', { password: 'clave-larga-1' });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain('/admin/users/u1/reset-password');
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body as string)).toEqual({ password: 'clave-larga-1' });
  });

  it('una petición GET no declara Content-Type', async () => {
    const fetchMock = vi.fn(async () => json(200, { setupRequired: false, legal: { termsVersion: 'a', privacyVersion: 'b' } }));
    await createApiClient({ fetch: fetchMock }).auth.status();
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect((init.headers as Record<string, string>)['Content-Type']).toBeUndefined();
  });

  it('conserva las claves de fieldErrors con puntos (legal.adult)', () => {
    const err = new ApiError('VALIDATION_FAILED', 400, { fieldErrors: { 'legal.adult': ['x'], username: ['y'] } });
    expect(Object.keys(fieldErrors(err))).toEqual(['legal.adult', 'username']);
  });

  it('formatWait pasa segundos a una espera legible', () => {
    expect(formatWait(1)).toBe('1 segundo');
    expect(formatWait(45)).toBe('45 segundos');
    expect(formatWait(60)).toBe('1 minuto');
    expect(formatWait(61)).toBe('2 minutos');
    expect(formatWait(900)).toBe('15 minutos');
    expect(formatWait(3600)).toBe('1 hora');
    expect(formatWait(5400)).toBe('2 horas');
  });

  it('valida la invitación con POST /auth/invitations/validate, sin consumirla', async () => {
    const fetchMock = vi.fn(async () => json(200, { invitedBy: { displayName: 'Ana' }, expiresAt: '2026-12-14T10:00:00.000Z' }));
    const api = createApiClient({ fetch: fetchMock });
    await expect(api.invitations.validate('bg-abc')).resolves.toEqual({ invitedBy: { displayName: 'Ana' }, expiresAt: '2026-12-14T10:00:00.000Z' });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('/api/auth/invitations/validate');
    expect(JSON.parse(init.body as string)).toEqual({ invitationCode: 'bg-abc' });
  });

  it('el pull manda cursor, límite y pendientes en la query y valida la respuesta', async () => {
    const fetchMock = vi.fn(async () => json(200, { changes: [], cursor: 0, hasMore: false, catalogVersion: 0 }));
    const api = createApiClient({ fetch: fetchMock });
    await api.sync.pull({ cursor: 12, limit: 500, pending: 3 });
    expect((fetchMock.mock.calls[0] as unknown as [string])[0]).toBe('/api/sync/pull?cursor=12&limit=500&pending=3');
    await api.sync.pull({ cursor: 0 });
    expect((fetchMock.mock.calls[1] as unknown as [string])[0]).toBe('/api/sync/pull?cursor=0');
  });

  it('el push envía las mutaciones y entiende rechazos con código', async () => {
    const id = '0b0f3a3e-5f4b-4a7e-9d51-1f3c2b7c9a10';
    const fetchMock = vi.fn(async () => json(200, { results: [{ mutationId: id, status: 'rejected', code: 'LIMIT_EXCEEDED', details: { limit: 'routines', max: 100 } }] }));
    const api = createApiClient({ fetch: fetchMock });
    const result = await api.sync.push({ mutations: [{ mutationId: id, entity: 'routine', op: 'delete', id, clientUpdatedAt: '2026-12-07T10:00:00.000Z' }] });
    expect(result.results[0]).toMatchObject({ status: 'rejected', code: 'LIMIT_EXCEEDED' });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('/api/sync/push');
    expect(init.method).toBe('POST');
  });

  it('pasa la señal de cancelación al fetch (timeout del motor)', async () => {
    const fetchMock = vi.fn(async () => json(200, { results: [] }));
    const api = createApiClient({ fetch: fetchMock });
    const controller = new AbortController();
    await api.sync.push({ mutations: [] }, controller.signal);
    expect((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].signal).toBe(controller.signal);
  });

  it('dispositivos: lista, corrige y quita', async () => {
    const device = { id: DEVICE, name: 'Android', formFactor: 'phone', os: 'android', osMajor: 15, appMode: 'browser', userCorrected: false, lastSeenAt: '2026-12-07T10:00:00.000Z', lastPushAt: null, lastPullAt: null, pendingCount: 0, hasSession: true, current: true };
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => (init?.method === 'DELETE' ? new Response(null, { status: 204 }) : init?.method === 'PATCH' ? json(200, { device }) : json(200, [device])));
    const api = createApiClient({ fetch: fetchMock as unknown as typeof fetch });
    expect(await api.devices.list()).toHaveLength(1);
    expect((await api.devices.patch(DEVICE, { name: 'Mi cel' })).device.id).toBe(DEVICE);
    await expect(api.devices.remove(DEVICE)).resolves.toBeUndefined();
    expect(fetchMock.mock.calls.map((c) => `${(c[1] as RequestInit | undefined)?.method ?? 'GET'} ${c[0]}`)).toEqual([`GET /api/devices`, `PATCH /api/devices/${DEVICE}`, `DELETE /api/devices/${DEVICE}`]);
  });

  it('borrar la cuenta manda la contraseña en un DELETE /me con JSON', async () => {
    const fetchMock = vi.fn(async () => new Response(null, { status: 204 }));
    const api = createApiClient({ fetch: fetchMock });
    await api.me.delete({ password: 'clave-larga-1' });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('/api/me');
    expect(init.method).toBe('DELETE');
    expect((init.headers as Record<string, string>)['Content-Type']).toBe('application/json');
    expect(JSON.parse(init.body as string)).toEqual({ password: 'clave-larga-1' });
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

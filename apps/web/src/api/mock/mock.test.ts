import { beforeEach, describe, expect, it } from 'vitest';
import { ApiError, createApiClient } from '../client.ts';
import { MOCK_SETUP_CODE, createMockApi } from './index.ts';

const DEVICE = { formFactor: 'phone', os: 'android', appMode: 'browser' } as const;
const LEGAL = { acceptTerms: true, acceptPrivacy: true, adult: true, termsVersion: '1.0-borrador', privacyVersion: '1.0-borrador' } as const;

function setup() {
  const mock = createMockApi();
  const api = createApiClient({ fetch: mock.fetch });
  return { mock, api };
}

async function ownerSession() {
  const ctx = setup();
  await ctx.api.auth.setup({ setupCode: MOCK_SETUP_CODE, username: 'dueno', displayName: 'Dueño', password: 'clave-larga-1', legal: LEGAL, device: DEVICE });
  return ctx;
}

async function codeError(promise: Promise<unknown>): Promise<string> {
  const err = await promise.catch((e: unknown) => e);
  return err instanceof ApiError ? err.code : 'NO_ERROR';
}

let ctx: ReturnType<typeof setup>;
beforeEach(() => {
  ctx = setup();
});

describe('API simulada (contrato de docs/architecture.md)', () => {
  it('sin usuarios pide el primer acceso; con código incorrecto 403, luego crea al dueño con sesión', async () => {
    expect((await ctx.api.auth.status()).setupRequired).toBe(true);
    const body = { username: 'dueno', displayName: 'Dueño', password: 'clave-larga-1', legal: LEGAL, device: DEVICE };
    expect(await codeError(ctx.api.auth.setup({ setupCode: 'mal', ...body }))).toBe('SETUP_CODE_INVALID');
    const res = await ctx.api.auth.setup({ setupCode: MOCK_SETUP_CODE, ...body });
    expect(res.user.role).toBe('owner');
    expect((await ctx.api.me.get()).user.username).toBe('dueno');
    expect(await codeError(ctx.api.auth.setup({ setupCode: MOCK_SETUP_CODE, ...body }))).toBe('SETUP_ALREADY_DONE');
  });

  it('exige las tres casillas: LEGAL_ACCEPTANCE_REQUIRED', async () => {
    const body = { setupCode: MOCK_SETUP_CODE, username: 'dueno', displayName: 'D', password: 'clave-larga-1', device: DEVICE };
    const bad = { ...LEGAL, adult: false } as unknown as typeof LEGAL;
    expect(await codeError(ctx.api.auth.setup({ ...body, legal: bad }))).toBe('LEGAL_ACCEPTANCE_REQUIRED');
  });

  it('rechaza datos inválidos con VALIDATION_FAILED y fieldErrors', async () => {
    const err = (await ctx.api.auth.setup({ setupCode: MOCK_SETUP_CODE, username: 'a', displayName: 'D', password: 'corta', legal: LEGAL, device: DEVICE }).catch((e: unknown) => e)) as ApiError;
    expect(err.code).toBe('VALIDATION_FAILED');
    expect(Object.keys(err.details?.fieldErrors as object)).toEqual(expect.arrayContaining(['username', 'password']));
  });

  it('las claves de fieldErrors usan la ruta completa con puntos, como la API real', async () => {
    const badDevice = { ...DEVICE, os: 'no-existe' } as never;
    const err = (await ctx.api.auth.setup({ setupCode: MOCK_SETUP_CODE, username: 'a', displayName: 'D', password: 'clave-larga-1', legal: LEGAL, device: badDevice }).catch((e: unknown) => e)) as ApiError;
    expect(Object.keys(err.details?.fieldErrors as object)).toEqual(expect.arrayContaining(['username', 'device.os']));
  });

  it('rechaza un método no seguro sin Content-Type JSON, como la guardia CSRF de la API', async () => {
    const res = await ctx.mock.fetch('/api/auth/logout', { method: 'POST' });
    expect(res.status).toBe(403);
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe('ORIGIN_NOT_ALLOWED');
    const ok = await ctx.mock.fetch('/api/auth/logout', { method: 'POST', headers: { 'Content-Type': 'application/json' } });
    expect(ok.status).toBe(204);
  });

  it('GET /me sin sesión es 401', async () => {
    expect(await codeError(ctx.api.me.get())).toBe('UNAUTHENTICATED');
  });

  it('login: credenciales malas (sin distinguir cuenta inexistente) y freno tras 10 fallos', async () => {
    const { api } = await ownerSession();
    await api.auth.logout();
    const bad = () => api.auth.login({ username: 'dueno', password: 'mal', device: DEVICE });
    expect(await codeError(bad())).toBe('INVALID_CREDENTIALS');
    expect(await codeError(api.auth.login({ username: 'nadie', password: 'x', device: DEVICE }))).toBe('INVALID_CREDENTIALS');
    for (let i = 0; i < 9; i++) await bad().catch(() => undefined);
    const err = (await bad().catch((e: unknown) => e)) as ApiError;
    expect(err.code).toBe('RATE_LIMITED');
    expect(err.retryAfter).toBe(900);
  });

  it('invitación: crear, registrar, usada; el dueño ve su estado', async () => {
    const { api } = await ownerSession();
    const inv = await api.invitations.create();
    await api.auth.logout();
    const reg = { invitationCode: inv.code, username: 'ana', displayName: 'Ana', password: 'otra-clave-1', legal: LEGAL, device: DEVICE };
    expect(await codeError(api.auth.register({ ...reg, invitationCode: 'xxx' }))).toBe('INVITATION_INVALID');
    expect((await api.auth.register(reg)).user.role).toBe('member');
    await api.auth.logout();
    expect(await codeError(api.auth.register({ ...reg, username: 'bea' }))).toBe('INVITATION_USED');
    await api.auth.login({ username: 'dueno', password: 'clave-larga-1', device: DEVICE });
    const list = await api.invitations.list();
    expect(list[0]).toMatchObject({ status: 'used', usedBy: { displayName: 'Ana' } });
  });

  it('un nombre de usuario repetido es USERNAME_TAKEN', async () => {
    const { api } = await ownerSession();
    const inv = await api.invitations.create();
    await api.auth.logout();
    expect(await codeError(api.auth.register({ invitationCode: inv.code, username: 'dueno', displayName: 'X', password: 'otra-clave-1', legal: LEGAL, device: DEVICE }))).toBe('USERNAME_TAKEN');
  });

  it('retirar una invitación la deja retirada y registrar da INVITATION_REVOKED', async () => {
    const { api } = await ownerSession();
    const inv = await api.invitations.create();
    await api.invitations.revoke(inv.id);
    await api.auth.logout();
    expect(await codeError(api.auth.register({ invitationCode: inv.code, username: 'ana', displayName: 'Ana', password: 'otra-clave-1', legal: LEGAL, device: DEVICE }))).toBe('INVITATION_REVOKED');
  });

  it('máximo 5 invitaciones pendientes: INVITATION_LIMIT_REACHED', async () => {
    const { api } = await ownerSession();
    await api.admin.setMaxAccounts(50);
    for (let i = 0; i < 5; i++) await api.invitations.create();
    expect(await codeError(api.invitations.create())).toBe('INVITATION_LIMIT_REACHED');
  });

  it('un miembro recibe FORBIDDEN en rutas de dueño', async () => {
    const { api } = await ownerSession();
    const inv = await api.invitations.create();
    await api.auth.logout();
    await api.auth.register({ invitationCode: inv.code, username: 'ana', displayName: 'Ana', password: 'otra-clave-1', legal: LEGAL, device: DEVICE });
    expect(await codeError(api.admin.users())).toBe('FORBIDDEN');
    expect(await codeError(api.invitations.list())).toBe('FORBIDDEN');
    expect(await codeError(api.invitations.create())).toBe('FORBIDDEN');
  });

  it('tope de cuentas: ACCOUNT_LIMIT_REACHED al invitar con el tope lleno', async () => {
    const { api } = await ownerSession();
    await api.admin.setMaxAccounts(1);
    const inv = await api.invitations.create().catch((e: unknown) => e);
    expect(inv).toBeInstanceOf(ApiError);
    expect((inv as ApiError).code).toBe('ACCOUNT_LIMIT_REACHED');
    expect((await api.admin.settings()).activeAccounts).toBe(1);
  });

  it('restablecer contraseña exige cambiarla: el resto de rutas da PASSWORD_CHANGE_REQUIRED hasta cambiarla', async () => {
    const { api } = await ownerSession();
    const inv = await api.invitations.create();
    await api.auth.logout();
    const ana = await api.auth.register({ invitationCode: inv.code, username: 'ana', displayName: 'Ana', password: 'otra-clave-1', legal: LEGAL, device: DEVICE });
    await api.auth.logout();
    await api.auth.login({ username: 'dueno', password: 'clave-larga-1', device: DEVICE });
    const { temporaryPassword } = await api.admin.resetPassword(ana.user.id);
    await api.auth.logout();
    const session = await api.auth.login({ username: 'ana', password: temporaryPassword, device: DEVICE });
    expect(session.user.mustChangePassword).toBe(true);
    expect((await api.me.get()).user.mustChangePassword).toBe(true);
    expect(await codeError(api.invitations.list())).toBe('PASSWORD_CHANGE_REQUIRED');
    expect(await codeError(api.me.changePassword({ currentPassword: 'mal', newPassword: 'nueva-clave-12' }))).toBe('INVALID_CREDENTIALS');
    await api.me.changePassword({ currentPassword: temporaryPassword, newPassword: 'nueva-clave-12' });
    expect((await api.me.get()).user.mustChangePassword).toBe(false);
  });

  it('desactivar impide ingresar (ACCOUNT_DISABLED); reactivar lo devuelve', async () => {
    const { api } = await ownerSession();
    const inv = await api.invitations.create();
    await api.auth.logout();
    const ana = await api.auth.register({ invitationCode: inv.code, username: 'ana', displayName: 'Ana', password: 'otra-clave-1', legal: LEGAL, device: DEVICE });
    await api.auth.logout();
    await api.auth.login({ username: 'dueno', password: 'clave-larga-1', device: DEVICE });
    await api.admin.deactivate(ana.user.id);
    expect(await codeError(api.admin.deactivate('00000000-0000-4000-8000-000000000000'))).toBe('NOT_FOUND');
    await api.auth.logout();
    expect(await codeError(api.auth.login({ username: 'ana', password: 'otra-clave-1', device: DEVICE }))).toBe('ACCOUNT_DISABLED');
    await api.auth.login({ username: 'dueno', password: 'clave-larga-1', device: DEVICE });
    await api.admin.reactivate(ana.user.id);
    await api.auth.logout();
    await api.auth.login({ username: 'ana', password: 'otra-clave-1', device: DEVICE });
  });

  it('traspasar el rol cambia dueño y miembro, con la contraseña del dueño', async () => {
    const { api } = await ownerSession();
    const inv = await api.invitations.create();
    await api.auth.logout();
    const ana = await api.auth.register({ invitationCode: inv.code, username: 'ana', displayName: 'Ana', password: 'otra-clave-1', legal: LEGAL, device: DEVICE });
    await api.auth.logout();
    await api.auth.login({ username: 'dueno', password: 'clave-larga-1', device: DEVICE });
    expect(await codeError(api.admin.transferOwnership(ana.user.id, { password: 'mal' }))).toBe('INVALID_CREDENTIALS');
    await api.admin.transferOwnership(ana.user.id, { password: 'clave-larga-1' });
    expect((await api.me.get()).user.role).toBe('member');
  });

  it('aceptar una versión legal distinta es LEGAL_VERSION_MISMATCH', async () => {
    const { api } = await ownerSession();
    expect(await codeError(api.me.acceptLegal({ termsVersion: '9', privacyVersion: '9' }))).toBe('LEGAL_VERSION_MISMATCH');
    await api.me.acceptLegal({ termsVersion: '1.0-borrador', privacyVersion: '1.0-borrador' });
  });
});

describe('catálogo simulado (GET /catalog)', () => {
  it('exige sesión, entrega la semilla con ETag y responde 304 con la versión conocida', async () => {
    const { api } = await ownerSession();
    const catalog = await api.catalog.get();
    expect(catalog?.version).toBe(1);
    expect(catalog?.exercises.length).toBeGreaterThanOrEqual(15);
    expect(new Set(catalog?.exercises.map((e) => e.bodyPart)).size).toBe(8);
    expect(await api.catalog.get(1)).toBeUndefined();
  });

  it('sin sesión responde UNAUTHENTICATED y sin catálogo importado, NOT_FOUND', async () => {
    const anon = createApiClient({ fetch: createMockApi().fetch });
    expect(await codeError(anon.catalog.get())).toBe('UNAUTHENTICATED');
    const mock = createMockApi({ catalog: 'none' });
    const api = createApiClient({ fetch: mock.fetch });
    await api.auth.setup({ setupCode: MOCK_SETUP_CODE, username: 'dueno', displayName: 'Dueño', password: 'clave-larga-1', legal: LEGAL, device: DEVICE });
    expect(await codeError(api.catalog.get())).toBe('NOT_FOUND');
  });
});

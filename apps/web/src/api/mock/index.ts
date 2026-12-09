/**
 * API simulada para desarrollo y pruebas de la fase 1 (sin 15a). Implementa en memoria las rutas de
 * cuentas, administración e invitaciones de docs/architecture.md («Contrato de API») y valida las
 * peticiones con los esquemas de `@app/shared`. Solo para pruebas y E2E (`VITE_API_MOCK=1`); la
 * app en desarrollo usa la API real. No es una implementación de seguridad: las claves
 * están en claro y el código de instalación es público (solo desarrollo).
 */
import {
  CURRENT_LEGAL_VERSIONS,
  type ErrorCode,
  ERROR_HTTP_STATUS,
  changePasswordRequestSchema,
  type DeviceInput,
  confirmPasswordRequestSchema,
  deleteAccountRequestSchema,
  legalAcceptRequestSchema,
  loginRequestSchema,
  patchAdminSettingsRequestSchema,
  patchDeviceRequestSchema,
  pullQuerySchema,
  pushRequestSchema,
  registerRequestSchema,
  setupRequestSchema,
  validateInvitationRequestSchema,
  validateMutation,
} from '@app/shared';
import type { z } from 'zod';
import { MOCK_CATALOG } from './catalog-fixture.ts';
import { buildDemoSeed } from './demo.ts';
import { type MockSharing, emptySharing, sharingRoutes } from './sharing.ts';

export const MOCK_SETUP_CODE = 'dev-setup-code';
const STORAGE_KEY = 'bg.mock.db';
const LIMITS = { customExercises: 200, routines: 100, noteChars: 1000 };
const MAX_PENDING_INVITATIONS = 5;
const INVITATION_TTL_MS = 7 * 24 * 3600 * 1000;
const LOGIN_FAILURES_BEFORE_THROTTLE = 10;
const THROTTLE_SECONDS = 900;

export interface MockUser {
  id: string;
  username: string;
  displayName: string;
  password: string;
  role: 'owner' | 'member';
  status: 'active' | 'disabled';
  mustChangePassword: boolean;
  createdAt: string;
  deviceIds: string[];
  acceptedTerms: string;
  acceptedPrivacy: string;
}

interface MockInvitation {
  id: string;
  code: string;
  createdAt: string;
  expiresAt: string;
  revoked: boolean;
  usedBy: string | null;
}

export interface MockRow {
  userId: string;
  entity: string;
  id: string;
  seq: number;
  deleted: boolean;
  clientUpdatedAt: string;
  data?: Record<string, unknown>;
}

interface MockDevice {
  id: string;
  userId: string;
  name: string;
  formFactor: DeviceInput['formFactor'];
  os: DeviceInput['os'];
  osMajor: number | null;
  appMode: DeviceInput['appMode'];
  userCorrected: boolean;
  lastSeenAt: string;
  lastPushAt: string | null;
  lastPullAt: string | null;
  pendingCount: number;
}

interface MockState {
  /** Secuencia global de cambios (`change_seq`). */
  seq: number;
  rows: MockRow[];
  /** `mutationId` ya aplicados (idempotencia). */
  applied: string[];
  devices: MockDevice[];
  users: MockUser[];
  invitations: MockInvitation[];
  maxAccounts: number;
  session: { userId: string; deviceId: string } | null;
  failures: Record<string, number>;
  sharing: MockSharing;
}

export interface MockOptions {
  /** `none` simula un servidor sin catálogo importado (404). Por defecto, la semilla `MOCK_CATALOG`. */
  catalog?: 'seed' | 'none';
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
  now?: () => number;
  /** Con el navegador sin conexión (`navigator.onLine`), el fetch falla como una red caída. Para E2E con `context.setOffline`. */
  networkAware?: boolean;
  /**
   * Datos de demostración (`./demo.ts`): dos cuentas con ~12 semanas de historial y una conexión activa.
   * Explícito y apagado por defecto para no alterar las fixtures de las pruebas. Solo siembra un estado vacío.
   */
  demo?: boolean;
}

class Reply extends Error {
  constructor(
    readonly code: ErrorCode,
    readonly details?: Record<string, unknown>,
    readonly headers: Record<string, string> = {},
  ) {
    super(code);
  }
}

const newState = (): MockState => ({ seq: 0, rows: [], applied: [], devices: [], users: [], invitations: [], maxAccounts: 10, session: null, failures: {}, sharing: emptySharing() });

function randomCode(): string {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(20));
  return `bg-${Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('')}`;
}

export function createMockApi(options: MockOptions = {}) {
  const now = options.now ?? Date.now;
  const storage = options.storage;
  const fresh = (): MockState => (options.demo ? { ...newState(), ...buildDemoSeed(now()) } : newState());
  const load = (): MockState => {
    try {
      const raw = storage?.getItem(STORAGE_KEY);
      if (!raw) return fresh();
      const saved = { ...newState(), ...(JSON.parse(raw) as MockState) };
      // Un estado guardado sin usuarios (visita previa sin demo) se siembra; con usuarios no se toca.
      return options.demo && saved.users.length === 0 ? fresh() : saved;
    } catch {
      return fresh();
    }
  };
  let state: MockState = load();
  const save = () => storage?.setItem(STORAGE_KEY, JSON.stringify(state));

  const invitationStatus = (inv: MockInvitation) =>
    inv.usedBy ? 'used' : inv.revoked ? 'revoked' : Date.parse(inv.expiresAt) <= now() ? 'expired' : 'pending';
  const activeCount = () => state.users.filter((u) => u.status === 'active').length;
  const pendingCount = () => state.invitations.filter((i) => invitationStatus(i) === 'pending').length;
  const publicUser = (u: MockUser) => ({ id: u.id, username: u.username, displayName: u.displayName, role: u.role, mustChangePassword: u.mustChangePassword });

  function parse<S extends z.ZodType>(schema: S, body: unknown): z.output<S> {
    const result = schema.safeParse(body);
    if (result.success) return result.data;
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of result.error.issues) {
      const key = issue.path.map(String).join('.') || '_';
      (fieldErrors[key] ??= []).push(issue.message);
    }
    throw new Reply('VALIDATION_FAILED', { fieldErrors });
  }

  function requireLegalFlags(body: unknown) {
    const legal = (body as { legal?: Record<string, unknown> } | null)?.legal;
    if (!legal || legal.acceptTerms !== true || legal.acceptPrivacy !== true || legal.adult !== true) {
      throw new Reply('LEGAL_ACCEPTANCE_REQUIRED');
    }
  }

  function startSession(user: MockUser, input: DeviceInput) {
    const at = new Date(now()).toISOString();
    let device = input.id ? state.devices.find((d) => d.id === input.id && d.userId === user.id) : undefined;
    if (!device) {
      device = {
        id: crypto.randomUUID(),
        userId: user.id,
        name: input.name ?? 'Dispositivo',
        formFactor: input.formFactor,
        os: input.os,
        osMajor: input.osMajor ?? null,
        appMode: input.appMode,
        userCorrected: false,
        lastSeenAt: at,
        lastPushAt: null,
        lastPullAt: null,
        pendingCount: 0,
      };
      state.devices.push(device);
    } else {
      device.appMode = input.appMode;
      device.lastSeenAt = at;
      if (!device.userCorrected) Object.assign(device, { formFactor: input.formFactor, os: input.os, osMajor: input.osMajor ?? null });
    }
    if (!user.deviceIds.includes(device.id)) user.deviceIds.push(device.id);
    state.session = { userId: user.id, deviceId: device.id };
    return { user: publicUser(user), deviceId: device.id };
  }

  function currentUser(allowPasswordChange = false): MockUser {
    const user = state.users.find((u) => u.id === state.session?.userId);
    if (!user || user.status !== 'active') throw new Reply('UNAUTHENTICATED');
    if (user.mustChangePassword && !allowPasswordChange) throw new Reply('PASSWORD_CHANGE_REQUIRED');
    return user;
  }

  function owner(): MockUser {
    const user = currentUser();
    if (user.role !== 'owner') throw new Reply('FORBIDDEN');
    return user;
  }

  function targetUser(id: string): MockUser {
    const user = state.users.find((u) => u.id === id);
    if (!user) throw new Reply('NOT_FOUND');
    return user;
  }

  function newAccount(body: Omit<z.output<typeof setupRequestSchema>, 'setupCode'>, role: 'owner' | 'member'): MockUser {
    if (state.users.some((u) => u.username === body.username)) throw new Reply('USERNAME_TAKEN');
    const user: MockUser = {
      id: crypto.randomUUID(),
      username: body.username,
      displayName: body.displayName,
      password: body.password,
      role,
      status: 'active',
      mustChangePassword: false,
      createdAt: new Date(now()).toISOString(),
      deviceIds: [],
      acceptedTerms: body.legal.termsVersion,
      acceptedPrivacy: body.legal.privacyVersion,
    };
    state.users.push(user);
    return user;
  }

  const publicDevice = (d: MockDevice) => {
    const { userId: _userId, ...rest } = d;
    return { ...rest, current: d.id === state.session?.deviceId, hasSession: d.id === state.session?.deviceId };
  };

  const bump = (user: MockUser, entity: string, id: string, deleted: boolean, clientUpdatedAt: string, data?: Record<string, unknown>) => {
    state.seq += 1;
    const row: MockRow = { userId: user.id, entity, id, seq: state.seq, deleted, clientUpdatedAt, ...(deleted || !data ? {} : { data }) };
    const at = state.rows.findIndex((r) => r.userId === user.id && r.entity === entity && r.id === id);
    if (at >= 0) state.rows[at] = row;
    else state.rows.push(row);
  };

  /** Lápidas en cascada: una sesión arrastra a sus ejercicios y series. */
  function tombstoneChildren(user: MockUser, entity: string, id: string, at: string) {
    const live = (e: string) => state.rows.filter((r) => r.userId === user.id && r.entity === e && !r.deleted);
    if (entity === 'workout') {
      for (const child of live('workoutExercise').filter((r) => r.data?.workoutId === id)) {
        bump(user, 'workoutExercise', child.id, true, at);
        tombstoneChildren(user, 'workoutExercise', child.id, at);
      }
    } else if (entity === 'workoutExercise') {
      for (const set of live('workoutSet').filter((r) => r.data?.workoutExerciseId === id)) bump(user, 'workoutSet', set.id, true, at);
    }
  }

  function applyMutation(user: MockUser, m: z.output<typeof pushRequestSchema>['mutations'][number]) {
    const done = (status: 'applied' | 'duplicate' | 'stale') => ({ mutationId: m.mutationId, status });
    const rejected = (code: 'VALIDATION_FAILED' | 'NOT_FOUND') => ({ mutationId: m.mutationId, status: 'rejected' as const, code });
    if (state.applied.includes(m.mutationId)) return done('duplicate');
    const checked = validateMutation(m);
    if (!checked.ok) return rejected('VALIDATION_FAILED');
    if (m.entity === 'userSettings' && m.id !== user.id) return rejected('NOT_FOUND');
    const existing = state.rows.find((r) => r.userId === user.id && r.entity === m.entity && r.id === m.id);
    state.applied.push(m.mutationId);
    if (existing?.deleted) return done('stale');
    if (existing && existing.clientUpdatedAt > m.clientUpdatedAt) return done('stale');
    if (checked.mutation.op === 'delete') {
      bump(user, m.entity, m.id, true, m.clientUpdatedAt);
      tombstoneChildren(user, m.entity, m.id, m.clientUpdatedAt);
    } else {
      bump(user, m.entity, m.id, false, m.clientUpdatedAt, checked.mutation.data);
    }
    return done('applied');
  }

  type Handler = (body: unknown, params: string[], query: URLSearchParams) => { status: number; body?: unknown };
  const ok = (body: unknown, status = 200) => ({ status, body });
  const noContent = () => ({ status: 204 });

  const routes: [string, RegExp, Handler][] = [
    ['GET', /^\/healthz$/, () => ok({ status: 'ok' })],
    ['GET', /^\/auth\/status$/, () => ok({ setupRequired: state.users.length === 0, legal: { termsVersion: CURRENT_LEGAL_VERSIONS.terms, privacyVersion: CURRENT_LEGAL_VERSIONS.privacy } })],
    ['POST', /^\/auth\/setup$/, (raw) => {
      if (state.users.length > 0) throw new Reply('SETUP_ALREADY_DONE');
      const code = (raw as { setupCode?: unknown } | null)?.setupCode;
      if (code !== MOCK_SETUP_CODE) throw new Reply('SETUP_CODE_INVALID');
      requireLegalFlags(raw);
      const body = parse(setupRequestSchema, raw);
      return ok(startSession(newAccount(body, 'owner'), body.device), 201);
    }],
    ['POST', /^\/auth\/register$/, (raw) => {
      requireLegalFlags(raw);
      const body = parse(registerRequestSchema, raw);
      const inv = state.invitations.find((i) => i.code === body.invitationCode);
      if (!inv) throw new Reply('INVITATION_INVALID');
      const status = invitationStatus(inv);
      if (status === 'used') throw new Reply('INVITATION_USED');
      if (status === 'revoked') throw new Reply('INVITATION_REVOKED');
      if (status === 'expired') throw new Reply('INVITATION_EXPIRED');
      if (activeCount() >= state.maxAccounts) throw new Reply('ACCOUNT_LIMIT_REACHED');
      const user = newAccount(body, 'member');
      inv.usedBy = user.id;
      return ok(startSession(user, body.device), 201);
    }],
    ['POST', /^\/auth\/login$/, (raw) => {
      const body = parse(loginRequestSchema, raw);
      if ((state.failures[body.username] ?? 0) >= LOGIN_FAILURES_BEFORE_THROTTLE) {
        throw new Reply('RATE_LIMITED', undefined, { 'Retry-After': String(THROTTLE_SECONDS) });
      }
      const user = state.users.find((u) => u.username === body.username);
      if (!user || user.password !== body.password) {
        state.failures[body.username] = (state.failures[body.username] ?? 0) + 1;
        throw new Reply('INVALID_CREDENTIALS');
      }
      if (user.status === 'disabled') throw new Reply('ACCOUNT_DISABLED');
      state.failures[body.username] = 0;
      return ok(startSession(user, body.device));
    }],
    ['POST', /^\/auth\/invitations\/validate$/, (raw) => {
      const body = parse(validateInvitationRequestSchema, raw);
      const inv = state.invitations.find((i) => i.code === body.invitationCode.trim());
      if (!inv) throw new Reply('INVITATION_INVALID');
      const status = invitationStatus(inv);
      if (status === 'used') throw new Reply('INVITATION_USED');
      if (status === 'revoked') throw new Reply('INVITATION_REVOKED');
      if (status === 'expired') throw new Reply('INVITATION_EXPIRED');
      if (activeCount() >= state.maxAccounts) throw new Reply('ACCOUNT_LIMIT_REACHED');
      const inviter = state.users.find((u) => u.role === 'owner');
      return ok({ invitedBy: { displayName: inviter?.displayName ?? '' }, expiresAt: inv.expiresAt });
    }],
    ['DELETE', /^\/me$/, (raw) => {
      const me = currentUser();
      const body = parse(deleteAccountRequestSchema, raw);
      if (me.password !== body.password) throw new Reply('INVALID_CREDENTIALS');
      if (me.role === 'owner' && state.users.some((u) => u.id !== me.id)) throw new Reply('OWNER_TRANSFER_REQUIRED');
      state.users = state.users.filter((u) => u.id !== me.id);
      state.sharing.connections = state.sharing.connections.filter((c) => c.a !== me.id && c.b !== me.id);
      state.rows = state.rows.filter((r) => r.userId !== me.id);
      state.devices = state.devices.filter((d) => d.userId !== me.id);
      state.session = null;
      return noContent();
    }],
    ...sharingRoutes({ state: () => state, currentUser: () => currentUser(), parse, fail: (code) => new Reply(code), now }),
    ['GET', /^\/devices$/, () => {
      const me = currentUser();
      return ok(state.devices.filter((d) => d.userId === me.id).map((d) => publicDevice(d)));
    }],
    ['PATCH', /^\/devices\/([^/]+)$/, (raw, [id]) => {
      const me = currentUser();
      const body = parse(patchDeviceRequestSchema, raw);
      const device = state.devices.find((d) => d.id === id && d.userId === me.id);
      if (!device) throw new Reply('NOT_FOUND');
      if (Object.entries(body).some(([key, value]) => value !== undefined && key !== 'appMode')) device.userCorrected = true;
      for (const [key, value] of Object.entries(body)) if (value !== undefined) (device as unknown as Record<string, unknown>)[key] = value;
      return ok({ device: publicDevice(device) });
    }],
    ['DELETE', /^\/devices\/([^/]+)$/, (_b, [id]) => {
      const me = currentUser();
      const device = state.devices.find((d) => d.id === id && d.userId === me.id);
      if (!device) throw new Reply('NOT_FOUND');
      if (device.id === state.session?.deviceId) throw new Reply('CANNOT_REMOVE_CURRENT_DEVICE');
      state.devices = state.devices.filter((d) => d !== device);
      me.deviceIds = me.deviceIds.filter((d) => d !== device.id);
      return noContent();
    }],
    ['POST', /^\/sync\/push$/, (raw) => {
      const me = currentUser();
      const body = parse(pushRequestSchema, raw);
      const device = state.devices.find((d) => d.id === state.session?.deviceId);
      if (device) device.lastPushAt = new Date(now()).toISOString();
      return ok({ results: body.mutations.map((m) => applyMutation(me, m)) });
    }],
    ['GET', /^\/sync\/pull$/, (_b, _p, query) => {
      const me = currentUser();
      const parsed = pullQuerySchema.safeParse(Object.fromEntries(query));
      if (!parsed.success) throw new Reply('VALIDATION_FAILED', { fieldErrors: {} });
      const { limit, pending } = parsed.data;
      // Un cursor mayor que la secuencia no puede ser legítimo: se lee desde 0.
      const from = parsed.data.cursor > state.seq ? 0 : parsed.data.cursor;
      const mine = state.rows.filter((r) => r.userId === me.id && r.seq > from).sort((a, b) => a.seq - b.seq);
      const page = mine.slice(0, limit);
      const device = state.devices.find((d) => d.id === state.session?.deviceId);
      if (device) {
        device.lastPullAt = new Date(now()).toISOString();
        if (pending !== undefined) device.pendingCount = pending;
      }
      return ok({
        changes: page.map((r) => ({ entity: r.entity, id: r.id, seq: r.seq, deleted: r.deleted, ...(r.deleted ? {} : { data: r.data }) })),
        cursor: page.length > 0 ? page[page.length - 1]!.seq : from,
        hasMore: mine.length > page.length,
        catalogVersion: options.catalog === 'none' ? 0 : MOCK_CATALOG.version,
      });
    }],
    ['POST', /^\/auth\/logout$/, () => {
      state.session = null;
      return noContent();
    }],
    ['GET', /^\/me$/, () => {
      const user = currentUser(true);
      const pending = user.acceptedTerms !== CURRENT_LEGAL_VERSIONS.terms || user.acceptedPrivacy !== CURRENT_LEGAL_VERSIONS.privacy;
      return ok({
        user: publicUser(user),
        deviceId: state.session?.deviceId,
        limits: LIMITS,
        legal: { termsVersion: CURRENT_LEGAL_VERSIONS.terms, privacyVersion: CURRENT_LEGAL_VERSIONS.privacy, pending },
      });
    }],
    ['POST', /^\/me\/password$/, (raw) => {
      const user = currentUser(true);
      const body = parse(changePasswordRequestSchema, raw);
      if (user.password !== body.currentPassword) throw new Reply('INVALID_CREDENTIALS');
      user.password = body.newPassword;
      user.mustChangePassword = false;
      return noContent();
    }],
    ['POST', /^\/me\/legal\/accept$/, (raw) => {
      const user = currentUser();
      const body = parse(legalAcceptRequestSchema, raw);
      if (body.termsVersion !== CURRENT_LEGAL_VERSIONS.terms || body.privacyVersion !== CURRENT_LEGAL_VERSIONS.privacy) {
        throw new Reply('LEGAL_VERSION_MISMATCH');
      }
      user.acceptedTerms = body.termsVersion;
      user.acceptedPrivacy = body.privacyVersion;
      return noContent();
    }],
    ['GET', /^\/admin\/users$/, () => {
      owner();
      return ok(state.users.map((u) => ({ id: u.id, username: u.username, displayName: u.displayName, role: u.role, status: u.status, createdAt: u.createdAt, deviceCount: u.deviceIds.length })));
    }],
    ['GET', /^\/admin\/settings$/, () => {
      owner();
      return ok({ maxAccounts: state.maxAccounts, activeAccounts: activeCount(), pendingInvitations: pendingCount(), limits: { ...LIMITS, pendingInvitations: MAX_PENDING_INVITATIONS } });
    }],
    ['PATCH', /^\/admin\/settings$/, (raw) => {
      owner();
      state.maxAccounts = parse(patchAdminSettingsRequestSchema, raw).maxAccounts;
      return ok({ maxAccounts: state.maxAccounts });
    }],
    ['POST', /^\/admin\/users\/([^/]+)\/reset-password$/, (raw, [id]) => {
      const me = owner();
      const body = parse(confirmPasswordRequestSchema, raw);
      if (me.password !== body.password) throw new Reply('INVALID_CREDENTIALS');
      const user = targetUser(id ?? '');
      if (user.id === me.id) throw new Reply('FORBIDDEN');
      user.password = `tmp-${crypto.randomUUID().slice(0, 8)}`;
      user.mustChangePassword = true;
      return ok({ temporaryPassword: user.password });
    }],
    ['POST', /^\/admin\/users\/([^/]+)\/deactivate$/, (_b, [id]) => {
      const me = owner();
      const user = targetUser(id ?? '');
      if (user.id === me.id) throw new Reply('FORBIDDEN');
      user.status = 'disabled';
      return noContent();
    }],
    ['POST', /^\/admin\/users\/([^/]+)\/reactivate$/, (_b, [id]) => {
      owner();
      const user = targetUser(id ?? '');
      if (user.status === 'disabled' && activeCount() >= state.maxAccounts) throw new Reply('ACCOUNT_LIMIT_REACHED');
      user.status = 'active';
      return noContent();
    }],
    ['POST', /^\/admin\/users\/([^/]+)\/transfer-ownership$/, (raw, [id]) => {
      const me = owner();
      const body = parse(confirmPasswordRequestSchema, raw);
      if (me.password !== body.password) throw new Reply('INVALID_CREDENTIALS');
      const target = targetUser(id ?? '');
      if (target.status === 'disabled') throw new Reply('ACCOUNT_DISABLED');
      if (target.id === me.id) throw new Reply('FORBIDDEN');
      me.role = 'member';
      target.role = 'owner';
      return noContent();
    }],
    ['POST', /^\/invitations$/, () => {
      const me = owner();
      if (pendingCount() >= MAX_PENDING_INVITATIONS) throw new Reply('INVITATION_LIMIT_REACHED');
      if (activeCount() + pendingCount() >= state.maxAccounts) throw new Reply('ACCOUNT_LIMIT_REACHED');
      void me;
      const created = now();
      const inv: MockInvitation = {
        id: crypto.randomUUID(),
        code: randomCode(),
        createdAt: new Date(created).toISOString(),
        expiresAt: new Date(created + INVITATION_TTL_MS).toISOString(),
        revoked: false,
        usedBy: null,
      };
      state.invitations.push(inv);
      return ok({ id: inv.id, code: inv.code, expiresAt: inv.expiresAt }, 201);
    }],
    ['GET', /^\/invitations$/, () => {
      owner();
      return ok(
        [...state.invitations].reverse().map((i) => ({
          id: i.id,
          createdAt: i.createdAt,
          expiresAt: i.expiresAt,
          status: invitationStatus(i),
          usedBy: i.usedBy ? { displayName: state.users.find((u) => u.id === i.usedBy)?.displayName ?? '' } : null,
        })),
      );
    }],
    ['DELETE', /^\/invitations\/([^/]+)$/, (_b, [id]) => {
      owner();
      const inv = state.invitations.find((i) => i.id === id);
      if (!inv) throw new Reply('NOT_FOUND');
      if (inv.usedBy) throw new Reply('INVITATION_USED');
      inv.revoked = true;
      return noContent();
    }],
  ];

  const mockFetch: typeof fetch = async (input, init) => {
    // Como una red caída: con el navegador sin conexión (modo avión de las pruebas E2E) la petición falla.
    if (options.networkAware && typeof navigator !== 'undefined' && navigator.onLine === false) throw new TypeError('Failed to fetch');
    // Como el servidor real, el estado es compartido: otra pestaña (mismo `storage`) pudo cambiar la sesión.
    if (storage) state = load();
    const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url, 'http://mock.local');
    const method = (init?.method ?? 'GET').toUpperCase();
    const path = url.pathname.replace(/^\/api/, '');
    const route = routes.find(([m, re]) => m === method && re.test(path));
    const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
      new Response(body === undefined ? null : JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...headers } });
    // Guardia CSRF de la API real (ADR 0004): los métodos no seguros exigen `Content-Type: application/json`.
    const contentType = new Headers(init?.headers).get('content-type')?.split(';')[0]?.trim().toLowerCase();
    if (!['GET', 'HEAD', 'OPTIONS'].includes(method) && contentType !== 'application/json') {
      return json(ERROR_HTTP_STATUS.ORIGIN_NOT_ALLOWED, { error: { code: 'ORIGIN_NOT_ALLOWED', message: 'Mock: ORIGIN_NOT_ALLOWED' } });
    }
    if (method === 'GET' && path === '/catalog') {
      try {
        currentUser();
      } catch {
        return json(401, { error: { code: 'UNAUTHENTICATED', message: 'Mock: UNAUTHENTICATED' } });
      }
      if (options.catalog === 'none') return json(404, { error: { code: 'NOT_FOUND', message: 'Mock: no catalog' } });
      const etag = `"${MOCK_CATALOG.version}"`;
      if (new Headers(init?.headers).get('if-none-match') === etag) return new Response(null, { status: 304, headers: { ETag: etag } });
      return json(200, MOCK_CATALOG, { ETag: etag, 'Cache-Control': 'private, no-cache' });
    }
    if (!route) return json(404, { error: { code: 'NOT_FOUND', message: 'Unknown route' } });
    try {
      const raw: unknown = typeof init?.body === 'string' ? JSON.parse(init.body) : undefined;
      const result = route[2](raw, route[1].exec(path)?.slice(1) ?? [], url.searchParams);
      save();
      return json(result.status, result.body);
    } catch (error) {
      save();
      if (error instanceof Reply) {
        return json(ERROR_HTTP_STATUS[error.code], { error: { code: error.code, message: `Mock: ${error.code}`, ...(error.details ? { details: error.details } : {}) } }, error.headers);
      }
      return json(500, { error: { code: 'INTERNAL', message: 'Mock failure' } });
    }
  };

  return {
    fetch: mockFetch,
    reset() {
      state = fresh();
      storage?.removeItem(STORAGE_KEY);
    },
  };
}

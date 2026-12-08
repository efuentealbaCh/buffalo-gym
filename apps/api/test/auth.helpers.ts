import type { AddressInfo } from 'node:net';
import { CURRENT_LEGAL_VERSIONS } from '@app/shared';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { pino, type Logger } from 'pino';
import { createApp } from '../src/app.ts';
import { ensureAppSettings } from '../src/auth/accounts.ts';
import { buildAppConfig, loadEnv, type AppConfig } from '../src/config/env.ts';
import { createDb, type Sql } from '../src/db/client.ts';
import { migrate } from '../src/db/migrate.ts';

export const ORIGIN = 'http://localhost:5173';
export const SETUP_CODE = 'setup-code-for-tests';
export const PASSWORD = 'una-clave-larga-123';

export const DEVICE = { formFactor: 'phone', os: 'android', appMode: 'browser' } as const;
export const LEGAL = {
  acceptTerms: true,
  acceptPrivacy: true,
  adult: true,
  termsVersion: CURRENT_LEGAL_VERSIONS.terms,
  privacyVersion: CURRENT_LEGAL_VERSIONS.privacy,
} as const;

export interface PgHarness {
  container: StartedPostgreSqlContainer;
  admin: Sql;
  opened: Sql[];
  counter: { n: number };
}

export async function startPostgres(): Promise<PgHarness> {
  const container = await new PostgreSqlContainer('postgres:18-alpine').start();
  return { container, admin: createDb(container.getConnectionUri(), { max: 1 }), opened: [], counter: { n: 0 } };
}

export async function stopPostgres(pg: PgHarness | undefined): Promise<void> {
  if (!pg) return;
  await Promise.all(pg.opened.map((s) => s.end({ timeout: 5 })));
  await pg.admin.end({ timeout: 5 });
  await pg.container.stop();
}

/** Base nueva y migrada dentro del contenedor, para que cada prueba parta de cero. */
export async function freshDb(pg: PgHarness, max = 8): Promise<Sql> {
  const name = `auth_${++pg.counter.n}`;
  await pg.admin.unsafe(`CREATE DATABASE ${name}`);
  const url = new URL(pg.container.getConnectionUri());
  url.pathname = `/${name}`;
  const sql = createDb(url.toString(), { max });
  pg.opened.push(sql);
  await migrate(sql);
  return sql;
}

export function testConfig(overrides: Partial<AppConfig> = {}): AppConfig {
  const base = buildAppConfig(loadEnv({ NODE_ENV: 'test', PUBLIC_ORIGIN: ORIGIN, SETUP_CODE }));
  return { ...base, ...overrides };
}

export interface TestApp {
  base: string;
  sql: Sql;
  config: AppConfig;
  clock: { now: Date };
  close: () => Promise<void>;
}

export async function startApp(sql: Sql, overrides: Partial<AppConfig> = {}, options: { logger?: Logger } = {}): Promise<TestApp> {
  const config = testConfig(overrides);
  await ensureAppSettings(sql, config.defaultMaxAccounts);
  const clock = { now: new Date() };
  const app = createApp({ logger: options.logger ?? pino({ level: 'silent' }), db: sql, config, now: () => clock.now });
  const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  return {
    base: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    sql,
    config,
    clock,
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}

export interface ApiResponse {
  status: number;
  body: any; // eslint-disable-line @typescript-eslint/no-explicit-any
  headers: Headers;
  setCookie: string | null;
}

interface RequestOptions {
  body?: unknown;
  origin?: string | null;
  contentType?: string | null;
  headers?: Record<string, string>;
}

/** Un cliente HTTP con su propia cookie: representa un dispositivo. */
export class Client {
  readonly app: TestApp;
  cookie: string | null = null;
  readonly defaultHeaders: Record<string, string>;

  constructor(app: TestApp, defaultHeaders: Record<string, string> = {}) {
    this.app = app;
    this.defaultHeaders = defaultHeaders;
  }

  async request(method: string, path: string, options: RequestOptions = {}): Promise<ApiResponse> {
    const headers: Record<string, string> = { ...this.defaultHeaders, ...options.headers };
    if (options.origin !== null) headers.origin = options.origin ?? ORIGIN;
    if (options.contentType !== null) headers['content-type'] = options.contentType ?? 'application/json';
    if (this.cookie) headers.cookie = this.cookie;
    const init: RequestInit = { method, headers };
    if (options.body !== undefined) init.body = typeof options.body === 'string' ? options.body : JSON.stringify(options.body);
    const res = await fetch(`${this.app.base}/api${path}`, init);
    const setCookie = res.headers.get('set-cookie');
    if (setCookie) {
      const pair = setCookie.split(';')[0] ?? '';
      this.cookie = pair.endsWith('=') ? null : pair;
    }
    const text = await res.text();
    return { status: res.status, body: text ? JSON.parse(text) : null, headers: res.headers, setCookie };
  }

  get = (path: string, options?: RequestOptions) => this.request('GET', path, options);
  post = (path: string, body?: unknown, options?: RequestOptions) => this.request('POST', path, { ...options, body: body ?? {} });
  patch = (path: string, body: unknown) => this.request('PATCH', path, { body });
  delete = (path: string, body?: unknown) => this.request('DELETE', path, { body: body ?? {} });

  setup(overrides: Record<string, unknown> = {}) {
    return this.post('/auth/setup', {
      setupCode: SETUP_CODE,
      username: 'dueno',
      displayName: 'Dueño',
      password: PASSWORD,
      legal: LEGAL,
      device: DEVICE,
      ...overrides,
    });
  }

  register(invitationCode: string, overrides: Record<string, unknown> = {}) {
    return this.post('/auth/register', {
      invitationCode,
      username: 'ana',
      displayName: 'Ana',
      password: PASSWORD,
      legal: LEGAL,
      device: DEVICE,
      ...overrides,
    });
  }

  login(username: string, password = PASSWORD, device: Record<string, unknown> = DEVICE) {
    return this.post('/auth/login', { username, password, device });
  }
}

/** Crea el dueno ya con sesion. */
export async function ownerClient(app: TestApp): Promise<Client> {
  const client = new Client(app);
  const res = await client.setup();
  if (res.status !== 201) throw new Error(`setup fallo: ${res.status} ${JSON.stringify(res.body)}`);
  return client;
}

export async function newInvitation(owner: Client): Promise<{ id: string; code: string }> {
  const res = await owner.post('/invitations');
  if (res.status !== 201) throw new Error(`invitacion fallo: ${res.status} ${JSON.stringify(res.body)}`);
  return res.body;
}

/** Registra a un miembro con una invitacion nueva y devuelve su cliente con sesion. */
export async function memberClient(app: TestApp, owner: Client, username = 'ana', displayName = 'Ana'): Promise<Client> {
  const { code } = await newInvitation(owner);
  const client = new Client(app);
  const res = await client.register(code, { username, displayName });
  if (res.status !== 201) throw new Error(`registro fallo: ${res.status} ${JSON.stringify(res.body)}`);
  return client;
}

/**
 * Toma el candado de registro (I-7) desde fuera. Mientras se mantiene, toda transaccion que cree
 * o reactive cuentas queda esperando; asi la prueba obliga a que las peticiones concurrentes
 * lleguen juntas al tope en vez de depender de la suerte del reloj.
 */
export async function holdRegistrationLock(sql: Sql): Promise<{ release: () => Promise<void> }> {
  let release!: () => void;
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  let acquired!: () => void;
  const hasLock = new Promise<void>((resolve) => {
    acquired = resolve;
  });
  const tx = sql.begin(async (t) => {
    await t`SELECT pg_advisory_xact_lock(hashtextextended('buffalo-gym:registration', 0))`;
    acquired();
    await released;
  });
  await hasLock;
  return { release: async () => { release(); await tx; } };
}

/** Espera a que `count` transacciones esten bloqueadas esperando un candado advisory. */
export async function waitForLockWaiters(sql: Sql, count: number, timeoutMs = 5_000): Promise<number> {
  const deadline = Date.now() + timeoutMs;
  let waiting = 0;
  while (Date.now() < deadline) {
    const [row] = await sql<{ n: number }[]>`SELECT count(*)::int AS n FROM pg_locks WHERE locktype = 'advisory' AND NOT granted`;
    waiting = row?.n ?? 0;
    if (waiting >= count) return waiting;
    await new Promise((r) => setTimeout(r, 25));
  }
  return waiting;
}

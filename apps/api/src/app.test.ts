import type { AddressInfo } from 'node:net';
import { pino } from 'pino';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from './app.ts';
import { loadEnv } from './config/env.ts';

describe('GET /api/healthz', () => {
  let server: ReturnType<ReturnType<typeof createApp>['listen']>;
  let base: string;

  beforeAll(async () => {
    const app = createApp({ logger: pino({ level: 'silent' }) });
    await new Promise<void>((resolve) => {
      server = app.listen(0, () => resolve());
    });
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  afterAll(() => new Promise<void>((resolve) => server.close(() => resolve())));

  it('responde 200 sin tocar la base', async () => {
    const res = await fetch(`${base}/api/healthz`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: 'ok' });
  });

  it('manda X-Content-Type-Options: nosniff, tambien en los errores', async () => {
    expect((await fetch(`${base}/api/healthz`)).headers.get('x-content-type-options')).toBe('nosniff');
    const missing = await fetch(`${base}/api/no-existe`);
    expect(missing.status).toBe(404);
    expect(missing.headers.get('x-content-type-options')).toBe('nosniff');
  });
});

describe('loadEnv', () => {
  it('aplica valores por defecto', () => {
    expect(loadEnv({})).toMatchObject({ PORT: 3000, NODE_ENV: 'development' });
  });

  it('rechaza un puerto invalido', () => {
    expect(() => loadEnv({ PORT: 'abc' })).toThrow(/PORT/);
  });
});

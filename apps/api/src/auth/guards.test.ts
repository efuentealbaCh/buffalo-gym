import type { AddressInfo } from 'node:net';
import type { ErrorResponse } from '@app/shared';
import express from 'express';
import { pino } from 'pino';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { AppConfig } from '../config/env.ts';
import { buildAppConfig, loadEnv } from '../config/env.ts';
import { errorHandler } from './errors.ts';
import { clientIpOf, clientIpMiddleware, originGuard, proxyGuard } from './guards.ts';

const ORIGIN = 'https://app.example.com';
function config(extra: Partial<AppConfig> = {}): AppConfig {
  return { ...buildAppConfig(loadEnv({ PUBLIC_ORIGIN: ORIGIN })), ...extra };
}

function serve(cfg: AppConfig): Promise<{ base: string; close: () => Promise<void> }> {
  const app = express();
  app.use(proxyGuard(cfg), clientIpMiddleware(cfg), originGuard(cfg), express.json());
  app.get('/ip', (_req, res) => res.json({ ip: clientIpOf(res) }));
  app.post('/echo', (req, res) => res.json({ body: req.body ?? null }));
  app.delete('/thing', (_req, res) => res.status(204).end());
  app.use(errorHandler(pino({ level: 'silent' })));
  return new Promise((resolve) => {
    const server = app.listen(0, () => {
      resolve({
        base: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
        close: () => new Promise<void>((r) => server.close(() => r())),
      });
    });
  });
}

const json = { 'content-type': 'application/json' };

describe('originGuard (CSRF, ADR 0004)', () => {
  let s: Awaited<ReturnType<typeof serve>>;
  beforeAll(async () => (s = await serve(config())));
  afterAll(() => s.close());

  it('deja pasar GET sin Origin', async () => {
    expect((await fetch(`${s.base}/ip`)).status).toBe(200);
  });

  it('acepta un POST con el Origin publico y JSON', async () => {
    const res = await fetch(`${s.base}/echo`, { method: 'POST', headers: { ...json, origin: ORIGIN }, body: '{"a":1}' });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ body: { a: 1 } });
  });

  it('rechaza un POST con otro Origin con ORIGIN_NOT_ALLOWED', async () => {
    const res = await fetch(`${s.base}/echo`, { method: 'POST', headers: { ...json, origin: 'https://evil.example.com' }, body: '{}' });
    expect(res.status).toBe(403);
    const body = (await res.json()) as ErrorResponse;
    expect(body.error.code).toBe('ORIGIN_NOT_ALLOWED');
    expect(body.error.message).not.toMatch(/origin|cabecera/i);
  });

  it('rechaza un POST sin Origin', async () => {
    const res = await fetch(`${s.base}/echo`, { method: 'POST', headers: json, body: '{}' });
    expect(res.status).toBe(403);
  });

  it('rechaza un POST que no es application/json aunque el Origin sea correcto', async () => {
    const res = await fetch(`${s.base}/echo`, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded', origin: ORIGIN },
      body: 'a=1',
    });
    expect(res.status).toBe(403);
    expect(((await res.json()) as ErrorResponse).error.code).toBe('ORIGIN_NOT_ALLOWED');
  });

  it('exige Origin tambien en DELETE', async () => {
    const bad = await fetch(`${s.base}/thing`, { method: 'DELETE', headers: json });
    expect(bad.status).toBe(403);
    const ok = await fetch(`${s.base}/thing`, { method: 'DELETE', headers: { ...json, origin: ORIGIN } });
    expect(ok.status).toBe(204);
  });

  it('acepta application/json con charset', async () => {
    const res = await fetch(`${s.base}/echo`, {
      method: 'POST',
      headers: { 'content-type': 'application/json; charset=utf-8', origin: ORIGIN },
      body: '{}',
    });
    expect(res.status).toBe(200);
  });
});

describe('proxyGuard e IP del cliente (ADR 0004)', () => {
  let s: Awaited<ReturnType<typeof serve>>;
  beforeAll(async () => (s = await serve(config({ proxySecret: 'secreto-del-proxy', trustClientIpHeader: true }))));
  afterAll(() => s.close());

  it('rechaza con 403 una peticion sin X-Proxy-Secret', async () => {
    const res = await fetch(`${s.base}/ip`);
    expect(res.status).toBe(403);
    expect(((await res.json()) as ErrorResponse).error.code).toBe('FORBIDDEN');
  });

  it('rechaza un secreto incorrecto', async () => {
    expect((await fetch(`${s.base}/ip`, { headers: { 'x-proxy-secret': 'otro' } })).status).toBe(403);
  });

  it('con el secreto correcto toma la IP de X-Client-IP', async () => {
    const res = await fetch(`${s.base}/ip`, { headers: { 'x-proxy-secret': 'secreto-del-proxy', 'x-client-ip': '203.0.113.9' } });
    expect(await res.json()).toEqual({ ip: '203.0.113.9' });
  });

  it('ignora un X-Client-IP que no es una IP valida', async () => {
    const res = await fetch(`${s.base}/ip`, { headers: { 'x-proxy-secret': 'secreto-del-proxy', 'x-client-ip': 'no-es-ip' } });
    expect(await res.json()).toEqual({ ip: null });
  });
});

describe('IP del cliente sin proxy (desarrollo)', () => {
  let s: Awaited<ReturnType<typeof serve>>;
  beforeAll(async () => (s = await serve(config({ proxySecret: undefined, trustClientIpHeader: false }))));
  afterAll(() => s.close());

  it('ignora X-Client-IP porque cualquiera podria falsearlo y usa la IP del socket', async () => {
    const res = await fetch(`${s.base}/ip`, { headers: { 'x-client-ip': '203.0.113.9' } });
    expect(await res.json()).toEqual({ ip: '127.0.0.1' });
  });
});

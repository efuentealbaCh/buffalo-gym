import type { AddressInfo } from 'node:net';
import type { ErrorResponse } from '@app/shared';
import { pino } from 'pino';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from './app.ts';

const lines: string[] = [];
let server: ReturnType<ReturnType<typeof createApp>['listen']>;
let base: string;

beforeAll(async () => {
  const logger = pino({ level: 'info' }, { write: (line: string) => void lines.push(line) });
  const app = createApp({ logger });
  await new Promise<void>((resolve) => {
    server = app.listen(0, () => resolve());
  });
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => new Promise<void>((resolve) => server.close(() => resolve())));

describe('logs de peticiones', () => {
  it('no escriben X-Proxy-Secret, cookies ni Authorization', async () => {
    lines.length = 0;
    await fetch(`${base}/api/healthz`, {
      headers: {
        'x-proxy-secret': 'secreto-del-proxy-que-no-debe-salir',
        cookie: 'bg_session=token-de-sesion-que-no-debe-salir',
        authorization: 'Bearer token-que-no-debe-salir',
      },
    });
    await new Promise((r) => setTimeout(r, 50));
    const output = lines.join('');
    expect(output).toContain('/api/healthz'); // si no hay linea, la prueba no demuestra nada
    expect(output).not.toContain('secreto-del-proxy');
    expect(output).not.toContain('token-de-sesion');
    expect(output).not.toContain('token-que-no-debe-salir');
  });
});

describe('rutas /api inexistentes', () => {
  it('responden 404 JSON NOT_FOUND del contrato, no HTML', async () => {
    const res = await fetch(`${base}/api/no-existe`);
    expect(res.status).toBe(404);
    expect(res.headers.get('content-type')).toMatch(/application\/json/);
    expect(((await res.json()) as ErrorResponse).error.code).toBe('NOT_FOUND');
  });
});

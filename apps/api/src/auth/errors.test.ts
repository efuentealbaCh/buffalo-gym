import type { AddressInfo } from 'node:net';
import type { ErrorResponse } from '@app/shared';
import { errorResponseSchema } from '@app/shared';
import express from 'express';
import { pino } from 'pino';
import { z } from 'zod';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ApiError, errorHandler, parseBody } from './errors.ts';

let server: ReturnType<ReturnType<typeof express>['listen']>;
let base: string;
const lines: string[] = [];

beforeAll(async () => {
  const app = express();
  app.use(express.json({ limit: '1kb' }));
  app.post('/parse', (req, res) => {
    const body = parseBody(z.object({ name: z.string().min(2), n: z.number() }), req.body);
    res.json(body);
  });
  app.get('/api-error', () => {
    throw new ApiError('INVITATION_EXPIRED');
  });
  app.get('/with-details', () => {
    throw new ApiError('LIMIT_EXCEEDED', { details: { limit: 'x', max: 3 } });
  });
  app.get('/rate', () => {
    throw new ApiError('RATE_LIMITED', { retryAfterSeconds: 42 });
  });
  app.get('/boom', () => {
    throw new Error('conexion a postgres://user:secreta@host fallo');
  });
  app.get('/db-error', () => {
    throw Object.assign(new Error('insert fallo'), { query: 'INSERT ...', parameters: ['$argon2id$hash-que-no-debe-loguearse'] });
  });
  app.use(
    errorHandler(
      pino({ level: 'error' }, { write: (line: string) => void lines.push(line) }),
    ),
  );
  await new Promise<void>((resolve) => {
    server = app.listen(0, () => resolve());
  });
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => new Promise<void>((resolve) => server.close(() => resolve())));

async function errorOf(res: Response): Promise<ErrorResponse['error']> {
  return errorResponseSchema.parse(await res.json()).error;
}

describe('errorHandler', () => {
  it('traduce ApiError a su HTTP del contrato y a un mensaje en espanol', async () => {
    const res = await fetch(`${base}/api-error`);
    expect(res.status).toBe(410);
    const error = await errorOf(res);
    expect(error.code).toBe('INVITATION_EXPIRED');
    expect(error.message).toBe('Esta invitación caducó. Pide una nueva.');
  });

  it('propaga details y Retry-After', async () => {
    const d = await fetch(`${base}/with-details`);
    expect((await errorOf(d)).details).toEqual({ limit: 'x', max: 3 });
    const r = await fetch(`${base}/rate`);
    expect(r.status).toBe(429);
    expect(r.headers.get('retry-after')).toBe('42');
  });

  it('un error inesperado responde INTERNAL sin detalles internos y lo registra sin secretos de la respuesta', async () => {
    const res = await fetch(`${base}/boom`);
    expect(res.status).toBe(500);
    const text = JSON.stringify(await res.json());
    expect(text).not.toContain('postgres');
    expect(text).not.toContain('secreta');
    expect(JSON.parse(text).error.code).toBe('INTERNAL');
  });

  it('el log de un error inesperado no incluye los parametros de la consulta', async () => {
    lines.length = 0;
    const res = await fetch(`${base}/db-error`);
    expect(res.status).toBe(500);
    expect(lines.join('')).toContain('insert fallo');
    expect(lines.join('')).not.toContain('hash-que-no-debe-loguearse');
  });

  it('JSON invalido o ausente es VALIDATION_FAILED 400, y un cuerpo enorme es PAYLOAD_TOO_LARGE 413', async () => {
    const bad = await fetch(`${base}/parse`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{no' });
    expect(bad.status).toBe(400);
    expect((await errorOf(bad)).code).toBe('VALIDATION_FAILED');
    const big = await fetch(`${base}/parse`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'x'.repeat(5000) }),
    });
    expect(big.status).toBe(413);
    expect((await errorOf(big)).code).toBe('PAYLOAD_TOO_LARGE');
  });
});

describe('parseBody', () => {
  it('devuelve el cuerpo tipado cuando es valido', async () => {
    const res = await fetch(`${base}/parse`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'ab', n: 3 }),
    });
    expect(await res.json()).toEqual({ name: 'ab', n: 3 });
  });

  it('marca los campos invalidos en details.fieldErrors sin eco del valor', async () => {
    const res = await fetch(`${base}/parse`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'a', n: 'texto-secreto' }),
    });
    expect(res.status).toBe(400);
    const error = await errorOf(res);
    expect(error.code).toBe('VALIDATION_FAILED');
    expect(Object.keys((error.details as { fieldErrors: Record<string, string[]> }).fieldErrors).sort()).toEqual(['n', 'name']);
    expect(JSON.stringify(error)).not.toContain('texto-secreto');
  });

  it('un cuerpo ausente (sin JSON) es VALIDATION_FAILED', async () => {
    const res = await fetch(`${base}/parse`, { method: 'POST' });
    expect(res.status).toBe(400);
  });
});

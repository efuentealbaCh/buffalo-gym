// Pruebas del Worker con el test runner de Node (sin dependencias): `node --test apps/web/worker/`.
import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { handleRequest, isApiPath, parseApiOrigin, type Env } from './index.ts';

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

function makeEnv(overrides: Partial<Env> = {}): Env {
  return {
    ASSETS: { fetch: async () => new Response('static', { status: 200 }) },
    API_ORIGIN: 'https://api.example.test',
    PROXY_SECRET: 'secret-for-tests',
    ...overrides,
  };
}

function stubFetch(response = new Response('{"status":"ok"}', { status: 200 })): { calls: Request[] } {
  const calls: Request[] = [];
  globalThis.fetch = (async (input: Request | string | URL) => {
    calls.push(input as Request);
    return response;
  }) as typeof fetch;
  return { calls };
}

describe('parseApiOrigin', () => {
  it('acepta solo https reales (y http hacia loopback)', () => {
    assert.equal(parseApiOrigin('http://127.0.0.1:3019')?.origin, 'http://127.0.0.1:3019');
    assert.equal(parseApiOrigin('http://api.example.test:3019'), null);
    assert.equal(parseApiOrigin('https://api.example.test')?.origin, 'https://api.example.test');
    assert.equal(parseApiOrigin('http://api.example.test'), null);
    assert.equal(parseApiOrigin('https://change-me.example.invalid'), null);
    assert.equal(parseApiOrigin('no es url'), null);
    assert.equal(parseApiOrigin(undefined), null);
  });
});

describe('isApiPath', () => {
  it('reconoce /api y /api/*, no /apis ni /x/api', () => {
    assert.equal(isApiPath('/api'), true);
    assert.equal(isApiPath('/api/healthz'), true);
    assert.equal(isApiPath('/apis'), false);
    assert.equal(isApiPath('/x/api/y'), false);
  });
});

describe('handleRequest', () => {
  it('reenvia /api/* con el secreto y la IP del Worker, ignorando lo que ponga el cliente', async () => {
    const { calls } = stubFetch();
    const request = new Request('https://app.workers.dev/api/sync/pull?cursor=7', {
      method: 'GET',
      headers: {
        'x-proxy-secret': 'falsificado',
        'x-client-ip': '6.6.6.6',
        'x-forwarded-for': '6.6.6.6',
        'cf-connecting-ip': '203.0.113.9',
        cookie: 'bg_session=abc',
      },
    });
    const response = await handleRequest(request, makeEnv());

    assert.equal(response.status, 200);
    assert.equal(calls.length, 1);
    const sent = calls[0] as Request;
    assert.equal(sent.url, 'https://api.example.test/api/sync/pull?cursor=7');
    assert.equal(sent.headers.get('x-proxy-secret'), 'secret-for-tests');
    assert.equal(sent.headers.get('x-client-ip'), '203.0.113.9');
    assert.equal(sent.headers.get('x-forwarded-for'), null);
    assert.equal(sent.headers.get('cookie'), 'bg_session=abc');
  });

  it('sin cf-connecting-ip no deja pasar un X-Client-IP del cliente', async () => {
    const { calls } = stubFetch();
    await handleRequest(
      new Request('https://app.workers.dev/api/healthz', { headers: { 'x-client-ip': '6.6.6.6' } }),
      makeEnv(),
    );
    assert.equal((calls[0] as Request).headers.get('x-client-ip'), null);
  });

  it('reenvia el cuerpo y el metodo de un POST', async () => {
    const { calls } = stubFetch();
    await handleRequest(
      new Request('https://app.workers.dev/api/sync/push', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{"a":1}',
      }),
      makeEnv(),
    );
    const sent = calls[0] as Request;
    assert.equal(sent.method, 'POST');
    assert.equal(await sent.text(), '{"a":1}');
  });

  it('devuelve la respuesta de la API sin tocarla (incluida Set-Cookie)', async () => {
    const upstream = new Response('{"ok":true}', { status: 201, headers: { 'set-cookie': 'bg_session=x; HttpOnly' } });
    stubFetch(upstream);
    const response = await handleRequest(new Request('https://app.workers.dev/api/auth/login', { method: 'POST', body: '{}' }), makeEnv());
    assert.equal(response.status, 201);
    assert.equal(response.headers.get('set-cookie'), 'bg_session=x; HttpOnly');
  });

  it('falla cerrado (503) si falta el secreto o la API es el placeholder', async () => {
    const { calls } = stubFetch();
    for (const env of [makeEnv({ PROXY_SECRET: undefined }), makeEnv({ API_ORIGIN: 'https://change-me.example.invalid' })]) {
      const response = await handleRequest(new Request('https://app.workers.dev/api/healthz'), env);
      assert.equal(response.status, 503);
      assert.equal(((await response.json()) as { error: { code: string } }).error.code, 'INTERNAL');
    }
    assert.equal(calls.length, 0);
  });

  it('responde 502 si la API no esta disponible', async () => {
    globalThis.fetch = (async () => {
      throw new TypeError('network');
    }) as typeof fetch;
    const response = await handleRequest(new Request('https://app.workers.dev/api/healthz'), makeEnv());
    assert.equal(response.status, 502);
  });

  it('lo que no es /api/* va a los estaticos y no a la API', async () => {
    const { calls } = stubFetch();
    const response = await handleRequest(new Request('https://app.workers.dev/rutinas'), makeEnv());
    assert.equal(await response.text(), 'static');
    assert.equal(calls.length, 0);
  });
});

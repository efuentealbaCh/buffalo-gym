/**
 * Worker de Cloudflare: reenvia `/api/*` a la API de Render y deja el resto a los estaticos.
 * Sin logica de negocio ni estado (docs/architecture.md, «Componentes y limites»; ADR 0003 y 0004).
 *
 * Seguridad: la API confia en `X-Proxy-Secret` (prueba de que la peticion paso por aqui) y toma la
 * IP del cliente solo de `X-Client-IP`. Por eso el Worker borra esas cabeceras si vienen del cliente
 * y pone las suyas. Se usan tipos propios minimos para no agregar `@cloudflare/workers-types`.
 */

export interface Env {
  /** Estaticos de `dist/` (binding `assets` de wrangler.jsonc). */
  ASSETS: { fetch(request: Request): Promise<Response> };
  /** Origen publico de la API, por ejemplo https://buffalo-gym-api.onrender.com. */
  API_ORIGIN?: string;
  /** Secreto compartido con la API (`wrangler secret put PROXY_SECRET`). */
  PROXY_SECRET?: string;
}

/** Cabeceras que el cliente podria falsificar o que no deben llegar a la API. */
const STRIPPED_REQUEST_HEADERS = [
  'x-proxy-secret',
  'x-client-ip',
  'x-forwarded-for',
  'x-forwarded-host',
  'x-forwarded-proto',
  'x-real-ip',
  'forwarded',
  'true-client-ip',
  'host',
];

function errorResponse(status: number, message: string): Response {
  return new Response(JSON.stringify({ error: { code: 'INTERNAL', message } }), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

/**
 * Devuelve el origen de la API si es una URL https real (http solo hacia loopback, para probar
 * `wrangler dev` contra una API local); si no, `null` y el Worker falla cerrado.
 */
export function parseApiOrigin(value: string | undefined): URL | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    if (url.protocol !== 'https:' && !(url.protocol === 'http:' && loopback)) return null;
    if (url.hostname === 'invalid' || url.hostname.endsWith('.invalid')) return null; // placeholder
    return url;
  } catch {
    return null;
  }
}

export function isApiPath(pathname: string): boolean {
  return pathname === '/api' || pathname.startsWith('/api/');
}

export async function handleRequest(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  // `run_worker_first` solo envia /api/* aqui; esto es defensa en profundidad.
  if (!isApiPath(url.pathname)) return env.ASSETS.fetch(request);

  const origin = parseApiOrigin(env.API_ORIGIN);
  if (!origin || !env.PROXY_SECRET) return errorResponse(503, 'Proxy is not configured');

  const upstream = new Request(new URL(url.pathname + url.search, origin), request);
  for (const name of STRIPPED_REQUEST_HEADERS) upstream.headers.delete(name);
  upstream.headers.set('x-proxy-secret', env.PROXY_SECRET);
  const clientIp = request.headers.get('cf-connecting-ip');
  if (clientIp) upstream.headers.set('x-client-ip', clientIp);

  try {
    // Sin seguir redirecciones: se las pasa al navegador tal cual. Sin cache en el borde.
    return await fetch(upstream, { redirect: 'manual' });
  } catch {
    return errorResponse(502, 'API unavailable');
  }
}

export default {
  fetch: handleRequest,
};

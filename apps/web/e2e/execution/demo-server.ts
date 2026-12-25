import { type IncomingMessage, type Server, type ServerResponse, createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { type DemoItem, type DemoMedia, buildDemoMedia } from './synthetic-media';

export interface MediaRequest {
  method: string;
  path: string;
  range: string | undefined;
}

export interface DemoOptions {
  /** Ejercicios con demostración sintética. */
  items: readonly DemoItem[];
  /** Sustituye el manifiesto por este texto (p. ej. JSON inválido). */
  manifestSource?: string;
  /** Sirve el clip con un byte cambiado: el sha256 ya no coincide con el manifiesto. */
  tamperClip?: boolean;
  /** No reemplaza el chunk del manifiesto: la app usa el del repositorio (hoy vacío). */
  realManifest?: boolean;
  /** Sustituye el chunk diferido de la biblioteca de animaciones (p. ej. con ejercicios activados). */
  animationSource?: string;
}

export interface DemoServer {
  url: string;
  media: DemoMedia;
  /** Peticiones a `/exercise-media/*` que llegaron a la red (las que atiende la service worker no aparecen). */
  mediaRequests: MediaRequest[];
  /** Todas las rutas pedidas al servidor. */
  allPaths: string[];
  /** Cuántas veces se sirvió el chunk del manifiesto. */
  manifestServed: () => number;
  /** Cuántas veces se sirvió la biblioteca de animaciones sintética. */
  animationServed: () => number;
  /** Mientras no sea 200, los medios responden con ese estado (error de carga). */
  setMediaStatus: (status: number) => void;
  /** Retiene las respuestas de `/exercise-media/*` hasta llamar a la función devuelta (estado «cargando» determinista). */
  holdMedia: () => () => void;
  close: () => Promise<void>;
}

const MANIFEST_CHUNK = /^\/assets\/exercise-media\.manifest-[\w-]+\.js$/u;
const ANIMATION_CHUNK = /^\/assets\/library-data-[\w-]+\.js$/u;
const SKIP_RESPONSE_HEADERS = new Set(['content-encoding', 'content-length', 'transfer-encoding', 'connection', 'keep-alive']);

/**
 * Servidor delante del `vite preview` real (el que levanta Playwright): reenvía todo tal cual (CSP, service worker, API
 * simulada en la página) salvo dos cosas: el chunk diferido del manifiesto de medios, que se reemplaza por uno sintético, y
 * `/exercise-media/*`, que sirve archivos sintéticos con rangos. Así el build y la CSP son los de producción y no hay red real.
 * Cada prueba usa su propio puerto, es decir su propio origen: service worker y cachés no se comparten entre pruebas.
 */
export async function startDemoServer(upstream: string, options: DemoOptions): Promise<DemoServer> {
  const media = buildDemoMedia(options.items);
  const mediaRequests: MediaRequest[] = [];
  const allPaths: string[] = [];
  let manifestHits = 0;
  let animationHits = 0;
  let mediaStatus = 200;
  let gate: Promise<void> | null = null;

  // Cabeceras reales del origen para los medios (CSP, nosniff…): se piden una vez al preview.
  const probe = await fetch(`${upstream}/manifest.webmanifest`);
  const baseHeaders: Record<string, string> = {};
  for (const name of ['content-security-policy', 'referrer-policy', 'x-content-type-options', 'permissions-policy', 'cross-origin-opener-policy']) {
    const value = probe.headers.get(name);
    if (value) baseHeaders[name] = value;
  }

  const serveMedia = async (req: IncomingMessage, res: ServerResponse, path: string) => {
    if (gate) await gate;
    mediaRequests.push({ method: req.method ?? 'GET', path, range: req.headers.range });
    const file = media.files.get(path.slice('/exercise-media/'.length));
    if (mediaStatus !== 200 || !file) {
      res.writeHead(mediaStatus !== 200 ? mediaStatus : 404, { ...baseHeaders, 'content-type': 'text/plain' }).end('no');
      return;
    }
    let bytes = Buffer.from(file.bytes);
    if (options.tamperClip && file.mime === 'video/mp4') bytes = Buffer.concat([bytes.subarray(0, bytes.length - 1), Buffer.from([bytes[bytes.length - 1]! ^ 0xff])]);
    const headers = { ...baseHeaders, 'content-type': file.mime, 'cache-control': 'public, max-age=31536000, immutable', 'accept-ranges': 'bytes' };
    const range = /^bytes=(\d*)-(\d*)$/u.exec(req.headers.range ?? '');
    if (range) {
      const start = range[1] ? Number(range[1]) : 0;
      const end = range[2] ? Math.min(Number(range[2]), bytes.length - 1) : bytes.length - 1;
      res.writeHead(206, { ...headers, 'content-range': `bytes ${start}-${end}/${bytes.length}`, 'content-length': String(end - start + 1) });
      res.end(req.method === 'HEAD' ? undefined : bytes.subarray(start, end + 1));
      return;
    }
    res.writeHead(200, { ...headers, 'content-length': String(bytes.length) });
    res.end(req.method === 'HEAD' ? undefined : bytes);
  };

  const forward = async (req: IncomingMessage, res: ServerResponse, url: string) => {
    const headers: Record<string, string> = {};
    for (const name of ['accept', 'accept-language', 'range', 'if-none-match', 'if-modified-since', 'cookie']) {
      const value = req.headers[name];
      if (typeof value === 'string') headers[name] = value;
    }
    const response = await fetch(`${upstream}${url}`, { method: req.method ?? 'GET', headers, redirect: 'manual' });
    const body = Buffer.from(await response.arrayBuffer());
    const out: Record<string, string> = {};
    response.headers.forEach((value, name) => {
      if (!SKIP_RESPONSE_HEADERS.has(name)) out[name] = value;
    });
    out['content-length'] = String(body.length);
    res.writeHead(response.status, out);
    res.end(req.method === 'HEAD' ? undefined : body);
  };

  const server: Server = createServer((req, res) => {
    const url = req.url ?? '/';
    const path = url.split('?')[0] ?? '/';
    allPaths.push(path);
    if (path.startsWith('/exercise-media/')) return void serveMedia(req, res, path);
    if (!options.realManifest && MANIFEST_CHUNK.test(path)) {
      manifestHits += 1;
      const source = options.manifestSource ?? `export default ${JSON.stringify(media.manifest)};`;
      res.writeHead(200, { ...baseHeaders, 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'public, max-age=31536000, immutable' }).end(source);
      return;
    }
    if (options.animationSource !== undefined && ANIMATION_CHUNK.test(path)) {
      animationHits += 1;
      res.writeHead(200, { ...baseHeaders, 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'public, max-age=31536000, immutable' }).end(options.animationSource);
      return;
    }
    forward(req, res, url).catch((failure: unknown) => {
      res.writeHead(502, { 'content-type': 'text/plain' }).end(`proxy: ${String(failure)}`);
    });
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;

  return {
    url: `http://127.0.0.1:${port}`,
    media,
    mediaRequests,
    allPaths,
    manifestServed: () => manifestHits,
    animationServed: () => animationHits,
    setMediaStatus: (status) => {
      mediaStatus = status;
    },
    holdMedia: () => {
      let release = () => {};
      gate = new Promise<void>((resolve) => {
        release = resolve;
      });
      return () => {
        gate = null;
        release();
      };
    },
    close: () =>
      new Promise<void>((resolve) => {
        server.closeAllConnections();
        server.close(() => resolve());
      }),
  };
}

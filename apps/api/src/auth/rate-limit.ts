export type RateLimitResult = { allowed: true } | { allowed: false; retryAfterSeconds: number };

export interface RateLimiter {
  hit(key: string, max: number): RateLimitResult;
  size(): number;
}

const WINDOW_MS = 60_000;
const DEFAULT_MAX_KEYS = 10_000;

/** Los 4 primeros grupos de una IPv6 (ya validada, con `::` y cola IPv4 posibles); null si no es IPv6. */
function ipv6Prefix64(ip: string): string[] | null {
  if (!ip.includes(':')) return null;
  let text = ip.toLowerCase().split('%')[0] ?? '';
  const tail = /(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(text);
  if (tail) {
    const [, a, b, c, d] = tail.map(Number);
    text = text.slice(0, tail.index) + `${(((a ?? 0) << 8) | (b ?? 0)).toString(16)}:${(((c ?? 0) << 8) | (d ?? 0)).toString(16)}`;
  }
  const [head = '', rest] = text.split('::');
  const left = head === '' ? [] : head.split(':');
  const right = rest === undefined || rest === '' ? [] : rest.split(':');
  const fill = rest === undefined ? [] : Array<string>(Math.max(0, 8 - left.length - right.length)).fill('0');
  const groups = [...left, ...fill, ...right].map((g) => g.replace(/^0+(?=.)/, ''));
  return groups.length === 8 ? groups.slice(0, 4) : null;
}

/**
 * Clave de limite de una IP (S-08): una IPv6 se agrupa por su /64 (una persona suele tener un /64 entero y
 * rotar dentro de el no debe evadir el limite); una IPv4 va tal cual.
 */
export function rateLimitKeyOfIp(ip: string | null): string {
  if (!ip) return 'unknown';
  const prefix = ipv6Prefix64(ip);
  return prefix ? `${prefix.join(':')}::/64` : ip;
}

/**
 * Ventana fija de 60 s en la memoria del proceso (ADR 0005). Es una sola instancia: un reinicio
 * que la vacie no importa, porque el freno de ingreso persiste en la base.
 */
export function createRateLimiter(options: { now?: () => number; maxKeys?: number } = {}): RateLimiter {
  const now = options.now ?? Date.now;
  const maxKeys = options.maxKeys ?? DEFAULT_MAX_KEYS;
  /** El orden de insercion del Map es el de `start`: una ventana que se renueva se borra y se vuelve a insertar al final. */
  const windows = new Map<string, { start: number; count: number }>();

  /** Descarta desde la mas antigua y se detiene en la primera vigente: no recorre el mapa entero. */
  function prune(at: number): void {
    for (const [key, w] of windows) {
      if (at - w.start < WINDOW_MS) break;
      windows.delete(key);
    }
  }

  return {
    hit(key, max) {
      const at = now();
      prune(at);
      let w = windows.get(key);
      if (!w) {
        // Al tope, cede la clave mas antigua: el mapa no crece sin limite aunque lleguen claves nuevas a raudales.
        while (windows.size >= maxKeys) windows.delete(windows.keys().next().value as string);
        w = { start: at, count: 0 };
        windows.set(key, w);
      }
      if (w.count >= max) return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((w.start + WINDOW_MS - at) / 1000)) };
      w.count += 1;
      return { allowed: true };
    },
    size: () => windows.size,
  };
}

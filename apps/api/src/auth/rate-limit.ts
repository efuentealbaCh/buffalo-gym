export type RateLimitResult = { allowed: true } | { allowed: false; retryAfterSeconds: number };

export interface RateLimiter {
  hit(key: string, max: number): RateLimitResult;
  size(): number;
}

const WINDOW_MS = 60_000;
const HARD_CAP = 10_000;

/**
 * Ventana fija de 60 s en la memoria del proceso (ADR 0005). Es una sola instancia: un reinicio
 * que la vacie no importa, porque el freno de ingreso persiste en la base.
 */
export function createRateLimiter(options: { now?: () => number } = {}): RateLimiter {
  const now = options.now ?? Date.now;
  const windows = new Map<string, { start: number; count: number }>();
  let lastPrune = now();

  function prune(at: number): void {
    for (const [key, w] of windows) if (at - w.start >= WINDOW_MS) windows.delete(key);
    lastPrune = at;
  }

  return {
    hit(key, max) {
      const at = now();
      if (at - lastPrune >= WINDOW_MS || windows.size >= HARD_CAP) prune(at);
      let w = windows.get(key);
      if (!w || at - w.start >= WINDOW_MS) {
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

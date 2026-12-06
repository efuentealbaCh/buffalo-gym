import { describe, expect, it } from 'vitest';
import { createRateLimiter } from './rate-limit.ts';

describe('createRateLimiter (ventana fija de 60 s en memoria)', () => {
  it('permite hasta el maximo y rechaza el siguiente con los segundos restantes', () => {
    let now = 1_000_000;
    const limiter = createRateLimiter({ now: () => now });
    for (let i = 0; i < 3; i++) expect(limiter.hit('ip:1', 3)).toEqual({ allowed: true });
    now += 20_000;
    expect(limiter.hit('ip:1', 3)).toEqual({ allowed: false, retryAfterSeconds: 40 });
  });

  it('abre una ventana nueva a los 60 s', () => {
    let now = 5_000;
    const limiter = createRateLimiter({ now: () => now });
    limiter.hit('k', 1);
    expect(limiter.hit('k', 1).allowed).toBe(false);
    now += 60_000;
    expect(limiter.hit('k', 1)).toEqual({ allowed: true });
  });

  it('cuenta cada clave por separado', () => {
    const limiter = createRateLimiter({ now: () => 0 });
    limiter.hit('a', 1);
    expect(limiter.hit('a', 1).allowed).toBe(false);
    expect(limiter.hit('b', 1).allowed).toBe(true);
  });

  it('descarta ventanas vencidas para no crecer sin limite', () => {
    let now = 0;
    const limiter = createRateLimiter({ now: () => now });
    for (let i = 0; i < 50; i++) limiter.hit(`k${i}`, 5);
    expect(limiter.size()).toBe(50);
    now += 120_000;
    limiter.hit('nuevo', 5);
    expect(limiter.size()).toBe(1);
  });
});

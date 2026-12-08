import { describe, expect, it } from 'vitest';
import { createRateLimiter, rateLimitKeyOfIp } from './rate-limit.ts';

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

describe('rateLimitKeyOfIp (S-08)', () => {
  it('deja las IPv4 tal cual', () => {
    expect(rateLimitKeyOfIp('203.0.113.7')).toBe('203.0.113.7');
    expect(rateLimitKeyOfIp(null)).toBe('unknown');
  });

  it('agrupa las IPv6 por /64: mismo prefijo, misma clave', () => {
    const a = rateLimitKeyOfIp('2001:db8:1:2:aaaa:bbbb:cccc:dddd');
    expect(a).toBe(rateLimitKeyOfIp('2001:db8:1:2::1'));
    expect(a).not.toBe(rateLimitKeyOfIp('2001:db8:1:3::1'));
    expect(a).toBe('2001:db8:1:2::/64');
  });

  it('expande las abreviaturas antes de recortar', () => {
    expect(rateLimitKeyOfIp('2001:db8::1')).toBe('2001:db8:0:0::/64');
    expect(rateLimitKeyOfIp('::1')).toBe('0:0:0:0::/64');
    expect(rateLimitKeyOfIp('FE80::ABCD')).toBe('fe80:0:0:0::/64');
  });
});

describe('createRateLimiter acotado (S-08)', () => {
  it('no supera el tope de claves aunque todas esten vigentes: descarta las mas antiguas', () => {
    const limiter = createRateLimiter({ now: () => 1_000, maxKeys: 100 });
    for (let i = 0; i < 250; i++) limiter.hit(`k${i}`, 5);
    expect(limiter.size()).toBeLessThanOrEqual(100);
    // La mas reciente sigue contando.
    for (let i = 0; i < 5; i++) limiter.hit('k249', 5);
    expect(limiter.hit('k249', 5).allowed).toBe(false);
  });

  it('descarta las vencidas sin recorrer las vigentes', () => {
    let now = 0;
    const limiter = createRateLimiter({ now: () => now, maxKeys: 1000 });
    for (let i = 0; i < 10; i++) limiter.hit(`old${i}`, 5);
    now = 30_000;
    for (let i = 0; i < 10; i++) limiter.hit(`mid${i}`, 5);
    now = 70_000; // las old vencieron, las mid no
    limiter.hit('new', 5);
    expect(limiter.size()).toBe(11);
  });

  it('una clave que renueva su ventana no queda por delante de ventanas mas viejas', () => {
    let now = 0;
    const limiter = createRateLimiter({ now: () => now, maxKeys: 1000 });
    limiter.hit('a', 1); // empieza en 0
    now = 10_000;
    limiter.hit('b', 1); // empieza en 10_000
    now = 61_000;
    limiter.hit('a', 1); // renueva: ahora empieza en 61_000
    now = 71_000; // b (10_000) vencio; a (61_000) no
    limiter.hit('c', 1);
    expect(limiter.size()).toBe(2);
    expect(limiter.hit('a', 1).allowed).toBe(false);
  });
});

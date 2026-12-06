import { isIP } from 'node:net';
import type { Request, RequestHandler, Response } from 'express';
import type { AppConfig } from '../config/env.ts';
import { safeEqual } from './crypto.ts';
import { ApiError } from './errors.ts';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/** Produccion: solo atiende lo que llega por el Worker con `X-Proxy-Secret` (ADR 0004). `/api/healthz` va antes. */
export function proxyGuard(config: AppConfig): RequestHandler {
  const expected = config.proxySecret;
  return (req, _res, next) => {
    if (!expected) {
      next();
      return;
    }
    const given = req.get('x-proxy-secret');
    if (given === undefined || !safeEqual(given, expected)) {
      next(new ApiError('FORBIDDEN'));
      return;
    }
    next();
  };
}

function normalizeIp(raw: string | undefined): string | null {
  if (!raw) return null;
  const value = raw.trim().replace(/^::ffff:/i, '');
  return isIP(value) ? value : null;
}

/** La IP del cliente: `X-Client-IP` solo detras del proxy de confianza; si no, la del socket. */
export function clientIpMiddleware(config: AppConfig): RequestHandler {
  return (req, res, next) => {
    res.locals.clientIp = config.trustClientIpHeader ? normalizeIp(req.get('x-client-ip')) : normalizeIp(req.socket.remoteAddress);
    next();
  };
}

export function clientIpOf(res: Response): string | null {
  return (res.locals.clientIp as string | null | undefined) ?? null;
}

/** CSRF (ADR 0004): en metodos no seguros, `Origin` igual a `PUBLIC_ORIGIN` y `Content-Type: application/json`. */
export function originGuard(config: AppConfig): RequestHandler {
  return (req: Request, _res, next) => {
    if (SAFE_METHODS.has(req.method)) {
      next();
      return;
    }
    const contentType = (req.get('content-type') ?? '').split(';')[0]?.trim().toLowerCase();
    if (req.get('origin') !== config.publicOrigin || contentType !== 'application/json') {
      next(new ApiError('ORIGIN_NOT_ALLOWED'));
      return;
    }
    next();
  };
}

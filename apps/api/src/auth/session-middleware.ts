import type { RequestHandler, Response } from 'express';
import type { AccountDeps } from './deps.ts';
import { ApiError } from './errors.ts';
import { clientIpOf } from './guards.ts';
import { rateLimitKeyOfIp, type RateLimiter } from './rate-limit.ts';
import { resolveSession, type SessionContext } from './sessions.ts';

export const SESSION_COOKIE = 'bg_session';

export function cookieOptions(deps: AccountDeps) {
  return { httpOnly: true, secure: deps.config.cookieSecure, sameSite: 'lax', path: '/api' } as const;
}

export function setSessionCookie(res: Response, deps: AccountDeps, token: string): void {
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions(deps), maxAge: deps.config.sessionTtlDays * 86_400_000 });
}

export function clearSessionCookie(res: Response, deps: AccountDeps): void {
  res.clearCookie(SESSION_COOKIE, cookieOptions(deps));
}

export function sessionOf(res: Response): SessionContext | null {
  return (res.locals.session as SessionContext | undefined) ?? null;
}

/** La sesion ya validada por `requireSession`; si falta, es un error de cableado y responde 401. */
export function currentSession(res: Response): SessionContext {
  const session = sessionOf(res);
  if (!session) throw new ApiError('UNAUTHENTICATED');
  return session;
}

/** Las respuestas de cuenta nunca se cachean. */
export const noStore: RequestHandler = (_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
};

/** Limite de peticiones por IP en toda la API (RATE_LIMIT_IP_PER_MIN). */
export function ipRateLimit(deps: AccountDeps, limiter: RateLimiter): RequestHandler {
  return (_req, res, next) => {
    const result = limiter.hit(`ip:${rateLimitKeyOfIp(clientIpOf(res))}`, deps.config.rateLimit.ipPerMin);
    next(result.allowed ? undefined : new ApiError('RATE_LIMITED', { retryAfterSeconds: result.retryAfterSeconds }));
  };
}

/** Limite por IP de las rutas publicas de `/auth/*` (RATE_LIMIT_AUTH_IP_PER_MIN). */
export function authIpRateLimit(deps: AccountDeps, limiter: RateLimiter): RequestHandler {
  return (_req, res, next) => {
    const result = limiter.hit(`auth-ip:${rateLimitKeyOfIp(clientIpOf(res))}`, deps.config.rateLimit.authIpPerMin);
    next(result.allowed ? undefined : new ApiError('RATE_LIMITED', { retryAfterSeconds: result.retryAfterSeconds }));
  };
}

/**
 * Resuelve la cookie `bg_session` en `res.locals.session` (sin exigirla) y aplica el limite por
 * usuario. Renueva la cookie cuando la sesion se extiende.
 */
export function loadSession(deps: AccountDeps, limiter: RateLimiter): RequestHandler {
  return async (req, res, next) => {
    const token = (req.cookies as Record<string, unknown> | undefined)?.[SESSION_COOKIE];
    if (typeof token !== 'string' || token.length === 0 || token.length > 200) {
      next();
      return;
    }
    const resolved = await resolveSession(deps.sql, token, { now: deps.now(), ttlDays: deps.config.sessionTtlDays });
    if (!resolved) {
      next();
      return;
    }
    res.locals.session = resolved.context;
    if (resolved.renewed) setSessionCookie(res, deps, token);
    const result = limiter.hit(`user:${resolved.context.userId}`, deps.config.rateLimit.userPerMin);
    next(result.allowed ? undefined : new ApiError('RATE_LIMITED', { retryAfterSeconds: result.retryAfterSeconds }));
  };
}

/**
 * Exige sesion. Con `must_change_password`, solo deja pasar a quien lo declara con
 * `allowWhilePasswordChangeRequired` (GET /me, POST /me/password, POST /auth/logout).
 */
export function requireSession(options: { allowWhilePasswordChangeRequired?: boolean } = {}): RequestHandler {
  return (_req, res, next) => {
    const session = sessionOf(res);
    if (!session) {
      next(new ApiError('UNAUTHENTICATED'));
      return;
    }
    if (session.mustChangePassword && !options.allowWhilePasswordChangeRequired) {
      next(new ApiError('PASSWORD_CHANGE_REQUIRED'));
      return;
    }
    next();
  };
}

/** `requireOwner` (ADR 0005): un miembro recibe 403 `FORBIDDEN` y nada cambia. Va despues de `requireSession`. */
export const requireOwner: RequestHandler = (_req, res, next) => {
  next(sessionOf(res)?.role === 'owner' ? undefined : new ApiError('FORBIDDEN'));
};

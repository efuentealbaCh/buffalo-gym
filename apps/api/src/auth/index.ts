import cookieParser from 'cookie-parser';
import express, { type Express } from 'express';
import { createAdminRouter } from '../admin/routes.ts';
import type { AccountDeps } from './deps.ts';
import { clientIpMiddleware, originGuard, proxyGuard } from './guards.ts';
import { createRateLimiter } from './rate-limit.ts';
import { createAuthRouter } from './routes.ts';
import { ipRateLimit, loadSession, noStore } from './session-middleware.ts';

/**
 * Guardas comunes de `/api/*` (proxy, IP, CSRF, limites, cookie y sesion) y las rutas de cuentas:
 * auth, me, admin e invitaciones. Las demas rutas de `/api` se registran DESPUES de esta llamada
 * para heredar las guardas, y el manejador de errores va al final de `createApp`.
 */
export function mountAccountApi(app: Express, deps: AccountDeps): void {
  const limiter = createRateLimiter({ now: () => deps.now().getTime() });
  app.use(
    '/api',
    proxyGuard(deps.config),
    clientIpMiddleware(deps.config),
    originGuard(deps.config),
    ipRateLimit(deps, limiter),
    express.json({ limit: '1mb' }),
    cookieParser(),
    loadSession(deps, limiter),
  );
  app.use(['/api/auth', '/api/me', '/api/admin', '/api/invitations'], noStore);
  app.use('/api', createAuthRouter(deps, limiter), createAdminRouter(deps));
}

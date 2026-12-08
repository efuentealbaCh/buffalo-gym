import type { HealthzResponse } from '@app/shared';
import express from 'express';
import type { Logger } from 'pino';
import { pinoHttp } from 'pino-http';
import { mountAccountApi } from './auth/index.ts';
import { createModulesRouter } from './modules/index.ts';
import { ApiError, errorHandler } from './auth/errors.ts';
import type { AppConfig } from './config/env.ts';
import type { Sql } from './db/client.ts';

export interface AppDeps {
  logger: Logger;
  /** Sin base (solo `/api/healthz`) las rutas de cuentas no se montan. */
  db?: Sql;
  config?: AppConfig;
  now?: () => Date;
}

export function createApp(deps: AppDeps): express.Express {
  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });
  app.use(
    pinoHttp({
      logger: deps.logger,
      // Nunca registrar credenciales (ADR 0012).
      redact: [
        'req.headers.cookie',
        'req.headers.authorization',
        'req.headers["x-proxy-secret"]',
        'res.headers["set-cookie"]',
      ],
    }),
  );

  app.get('/api/healthz', (_req, res) => {
    const body: HealthzResponse = { status: 'ok' };
    res.status(200).json(body);
  });

  if (deps.db && deps.config) {
    const accountDeps = { sql: deps.db, config: deps.config, now: deps.now ?? (() => new Date()), logger: deps.logger };
    mountAccountApi(app, accountDeps);
    // Las rutas de otros modulos de /api (dispositivos, catalogo, sync...) van aqui, despues de las guardas.
    app.use('/api', createModulesRouter(accountDeps));
  }

  // Cualquier otra ruta de /api responde con el sobre de error del contrato.
  app.use('/api', (_req, _res, next) => next(new ApiError('NOT_FOUND')));

  app.use(errorHandler(deps.logger));
  return app;
}

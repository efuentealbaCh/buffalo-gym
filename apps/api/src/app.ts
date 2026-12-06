import type { HealthzResponse } from '@app/shared';
import express from 'express';
import type { Logger } from 'pino';
import { pinoHttp } from 'pino-http';

export function createApp(deps: { logger: Logger }): express.Express {
  const app = express();
  app.disable('x-powered-by');
  app.use(
    pinoHttp({
      logger: deps.logger,
      // Nunca registrar credenciales (ADR 0012).
      redact: ['req.headers.cookie', 'req.headers.authorization', 'res.headers["set-cookie"]'],
    }),
  );

  app.get('/api/healthz', (_req, res) => {
    const body: HealthzResponse = { status: 'ok' };
    res.status(200).json(body);
  });

  return app;
}

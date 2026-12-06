import type { Logger } from 'pino';
import type { AppConfig } from '../config/env.ts';
import type { Sql } from '../db/client.ts';

/** Dependencias comunes de los servicios y rutas de cuentas. El reloj es inyectable para las pruebas. */
export interface AccountDeps {
  sql: Sql;
  config: AppConfig;
  now: () => Date;
  logger: Logger;
}

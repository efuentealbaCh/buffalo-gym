import { pino } from 'pino';
import { createApp } from './app.ts';
import { ensureAppSettings } from './auth/accounts.ts';
import { purgeLoginAttempts } from './auth/login-throttle.ts';
import { buildAppConfig, loadEnv } from './config/env.ts';
import { createDb } from './db/client.ts';

const env = loadEnv();
const logger = pino({ level: env.LOG_LEVEL });
if (!env.DATABASE_URL) {
  logger.fatal('DATABASE_URL es obligatoria');
  process.exit(1);
}
const config = buildAppConfig(env);
const db = createDb(env.DATABASE_URL);
await ensureAppSettings(db, config.defaultMaxAccounts);
await purgeLoginAttempts(db, new Date());
// Se purga lo que tenga mas de 1 dia (ADR 0005); la API duerme y despierta, asi que tambien al arrancar.
const purgeTimer = setInterval(() => {
  purgeLoginAttempts(db, new Date()).catch((err: unknown) => logger.error({ err }, 'login_attempts purge failed'));
}, 3_600_000);
purgeTimer.unref();

const app = createApp({ logger, db, config });

const server = app.listen(env.PORT, () => {
  logger.info({ port: env.PORT }, 'api listening');
});

function shutdown(signal: string): void {
  logger.info({ signal }, 'shutting down');
  server.close(() => {
    void db.end({ timeout: 5 }).finally(() => process.exit(0));
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

import { passwordSchema } from '@app/shared';

export type SeedErrorCode =
  | 'PRODUCTION'
  | 'NO_DATABASE_URL'
  | 'REMOTE_DATABASE'
  | 'NO_PASSWORD'
  | 'WEAK_PASSWORD'
  | 'CATALOG_MISSING'
  | 'NO_OWNER'
  | 'USERNAME_TAKEN'
  | 'ACCOUNT_LIMIT'
  | 'ACCOUNT_DISABLED'
  | 'PUSH_REJECTED'
  | 'CONNECTION_FAILED';

/** Una negativa o un fallo esperado del seed. El mensaje es para la persona y nunca lleva claves ni URLs. */
export class SeedError extends Error {
  readonly code: SeedErrorCode;

  constructor(code: SeedErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}

/**
 * ¿La URL apunta a esta maquina? Solo `localhost`, `127.0.0.0/8` y `::1`. Un nombre de servicio de Docker,
 * una IP privada o un socket Unix (sin host) cuentan como NO locales: ante la duda, el seed se niega.
 */
export function isLocalDatabaseUrl(databaseUrl: string): boolean {
  let host: string;
  try {
    host = new URL(databaseUrl).hostname.toLowerCase();
  } catch {
    return false;
  }
  return host === 'localhost' || host === '[::1]' || /^127(\.\d{1,3}){3}$/.test(host);
}

/**
 * Las barreras previas a tocar la base: nunca en produccion, solo contra una base local y con la clave de
 * las cuentas demo en `SEED_DEMO_PASSWORD`. Devuelve lo que el seed necesita; no imprime nada.
 */
export function assertSeedAllowed(env: NodeJS.ProcessEnv): { databaseUrl: string; password: string } {
  if (env.NODE_ENV?.trim().toLowerCase() === 'production') {
    throw new SeedError('PRODUCTION', 'seed:demo se niega a correr con NODE_ENV=production. Es solo para bases de desarrollo.');
  }
  const databaseUrl = env.DATABASE_URL;
  if (!databaseUrl) throw new SeedError('NO_DATABASE_URL', 'Falta DATABASE_URL en el entorno (o en el archivo .env).');
  if (!isLocalDatabaseUrl(databaseUrl)) {
    throw new SeedError('REMOTE_DATABASE', 'seed:demo se niega a correr: el host de DATABASE_URL no es local (localhost, 127.0.0.1 o ::1).');
  }
  const password = env.SEED_DEMO_PASSWORD;
  if (!password) throw new SeedError('NO_PASSWORD', 'Falta SEED_DEMO_PASSWORD: es la contraseña de las cuentas demo (ver .env.example).');
  if (!passwordSchema.safeParse(password).success) {
    throw new SeedError('WEAK_PASSWORD', 'SEED_DEMO_PASSWORD debe tener entre 10 y 128 caracteres.');
  }
  return { databaseUrl, password };
}

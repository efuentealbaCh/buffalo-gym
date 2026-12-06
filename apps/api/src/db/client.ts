import postgres from 'postgres';

export type Sql = postgres.Sql;

export interface DbOptions {
  /** Conexiones del pool. ADR 0003: un solo proceso con 5 conexiones directas (sin pooler). */
  max?: number;
}

/**
 * Crea el cliente de Postgres. Los `numeric` y `bigint` llegan como texto para no perder
 * precision (por ejemplo `weight_kg`, ADR 0010); las fechas llegan como `Date`.
 */
export function createDb(databaseUrl: string, options: DbOptions = {}): Sql {
  return postgres(databaseUrl, {
    max: options.max ?? 5,
    connect_timeout: 15,
    idle_timeout: 30,
    onnotice: () => {},
  });
}

/** Host y puerto de la URL sin usuario ni clave, con el host enmascarado (para logs). */
export function describeDatabaseTarget(databaseUrl: string): string {
  const url = new URL(databaseUrl);
  const host = url.hostname;
  const local = host === 'localhost' || host === '127.0.0.1' || host === '::1' || host === '[::1]';
  const masked = local ? host : `${host.slice(0, 3)}***${host.slice(-4)}`;
  const database = url.pathname.replace(/^\//, '');
  return `${masked}:${url.port || '5432'}/${database}`;
}

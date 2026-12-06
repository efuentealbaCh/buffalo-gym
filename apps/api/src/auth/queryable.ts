import type postgres from 'postgres';
import type { Sql } from '../db/client.ts';

/** Lo que aceptan los servicios que corren tanto sueltos como dentro de `sql.begin`. */
export type Queryable = Sql | postgres.TransactionSql;

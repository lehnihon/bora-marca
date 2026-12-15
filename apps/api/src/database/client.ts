import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import pg from 'pg';

import * as schema from './schema/index.js';

export type Database = NodePgDatabase<typeof schema>;
/** Cliente dentro de `db.transaction(...)`: mesma API de queries. */
export type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0];
export type DbOrTx = Database | Transaction;

export const PG_POOL = Symbol('PG_POOL');
export const DATABASE = Symbol('DATABASE');

export interface PoolOptions {
  readonly connectionString: string;
  readonly max?: number;
  readonly applicationName?: string;
}

/**
 * Pool server-only. `TimeZone=UTC` garante instantes em UTC também nas colunas `timestamp` sem fuso que o
 * Better Auth gera (DATABASE_SCHEMA §2.3).
 */
export function createPool({
  connectionString,
  max = 10,
  applicationName = 'bora-marca-api',
}: PoolOptions): pg.Pool {
  return new pg.Pool({
    connectionString,
    max,
    application_name: applicationName,
    options: '-c TimeZone=UTC',
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  });
}

export function createDatabase(pool: pg.Pool): Database {
  return drizzle(pool, { schema, casing: 'snake_case' });
}

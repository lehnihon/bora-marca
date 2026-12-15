import { fileURLToPath } from 'node:url';

import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import type pg from 'pg';

/** Pasta `apps/api/drizzle`, válida tanto em `src/` (tsx) quanto em `dist/` (build). */
export const MIGRATIONS_FOLDER = fileURLToPath(new URL('../../drizzle', import.meta.url));

/** Chave arbitrária e fixa do advisory lock das migrations do projeto. */
const MIGRATION_LOCK_KEY = 4_206_031_001;

/**
 * Aplica as migrations pendentes com advisory lock: execuções concorrentes (dois jobs, dois terminais)
 * esperam em vez de disputar. Nunca é chamado no startup da API ou do worker (ARCHITECTURE §13.1).
 */
export async function runMigrations(
  pool: pg.Pool,
  migrationsFolder = MIGRATIONS_FOLDER,
): Promise<void> {
  const lockClient = await pool.connect();
  try {
    await lockClient.query('SELECT pg_advisory_lock($1)', [MIGRATION_LOCK_KEY]);
    // Mesma conexão do lock: funciona com pool de 1 conexão e o lock cobre exatamente estas queries.
    await migrate(drizzle(lockClient), { migrationsFolder });
  } finally {
    await lockClient
      .query('SELECT pg_advisory_unlock($1)', [MIGRATION_LOCK_KEY])
      .catch(() => undefined);
    lockClient.release();
  }
}

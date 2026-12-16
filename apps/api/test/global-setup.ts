import { randomBytes } from 'node:crypto';

import pg from 'pg';
import type { TestProject } from 'vitest/node';

import { createPool } from '../src/database/client.js';
import { runMigrations } from '../src/database/migrations.js';

declare module 'vitest' {
  export interface ProvidedContext {
    databaseUrl: string;
    adminDatabaseUrl: string;
  }
}

function withDatabase(url: string, database: string): string {
  const parsed = new URL(url);
  parsed.pathname = `/${database}`;
  return parsed.toString();
}

/** Cria um banco descartável já migrado; `drop` o apaga. */
export async function createTestDatabase(adminUrl: string) {
  const name = `bora_marca_test_${randomBytes(6).toString('hex')}`;
  const run = async (statement: string) => {
    const client = new pg.Client({ connectionString: adminUrl });
    await client.connect();
    await client.query(statement);
    await client.end();
  };
  await run(`CREATE DATABASE "${name}"`);
  const url = withDatabase(adminUrl, name);
  const pool = createPool({ connectionString: url, max: 2 });
  try {
    await runMigrations(pool);
  } finally {
    await pool.end();
  }
  return { url, drop: () => run(`DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`) };
}

export default async function setup(project: TestProject): Promise<() => Promise<void>> {
  const baseUrl = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;
  if (!baseUrl) {
    throw new Error(
      'Testes da API exigem PostgreSQL real: defina TEST_DATABASE_URL ou DATABASE_URL (make dev sobe o banco local).',
    );
  }
  const adminUrl = withDatabase(baseUrl, 'postgres');
  const database = await createTestDatabase(adminUrl);

  project.provide('databaseUrl', database.url);
  project.provide('adminDatabaseUrl', adminUrl);

  return database.drop;
}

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

export default async function setup(project: TestProject): Promise<() => Promise<void>> {
  const baseUrl = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;
  if (!baseUrl) {
    throw new Error(
      'Testes da API exigem PostgreSQL real: defina TEST_DATABASE_URL ou DATABASE_URL (make dev sobe o banco local).',
    );
  }
  const database = `bora_marca_test_${randomBytes(6).toString('hex')}`;
  const adminUrl = withDatabase(baseUrl, 'postgres');

  const admin = new pg.Client({ connectionString: adminUrl });
  await admin.connect();
  await admin.query(`CREATE DATABASE "${database}"`);
  await admin.end();

  const url = withDatabase(baseUrl, database);
  const pool = createPool({ connectionString: url, max: 2 });
  try {
    await runMigrations(pool);
  } finally {
    await pool.end();
  }

  project.provide('databaseUrl', url);
  project.provide('adminDatabaseUrl', adminUrl);

  return async () => {
    const client = new pg.Client({ connectionString: adminUrl });
    await client.connect();
    await client.query(`DROP DATABASE IF EXISTS "${database}" WITH (FORCE)`);
    await client.end();
  };
}

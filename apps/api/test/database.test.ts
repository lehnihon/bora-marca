import { randomBytes } from 'node:crypto';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import pg from 'pg';
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';

import { createPool } from '../src/database/client.js';
import { MIGRATIONS_FOLDER, runMigrations } from '../src/database/migrations.js';

/** Banco próprio deste arquivo: migrations em banco limpo, reexecução e execução concorrente. */
let url: string;
let upgradeUrl: string;
const created: string[] = [];

async function createDb(prefix: string): Promise<string> {
  const name = `${prefix}_${randomBytes(6).toString('hex')}`;
  const admin = new pg.Client({ connectionString: inject('adminDatabaseUrl') });
  await admin.connect();
  await admin.query(`CREATE DATABASE "${name}"`);
  await admin.end();
  created.push(name);
  const parsed = new URL(inject('adminDatabaseUrl'));
  parsed.pathname = `/${name}`;
  return parsed.toString();
}

beforeAll(async () => {
  url = await createDb('bora_marca_mig');
  upgradeUrl = await createDb('bora_marca_upg');
});

afterAll(async () => {
  const admin = new pg.Client({ connectionString: inject('adminDatabaseUrl') });
  await admin.connect();
  for (const name of created) await admin.query(`DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`);
  await admin.end();
});

/** Cópia das migrations contendo só as `count` primeiras entradas do journal (estado de uma versão anterior). */
function migrationsUpTo(count: number): { folder: string; cleanup: () => void } {
  const dir = mkdtempSync(join(tmpdir(), 'bm-mig-'));
  const folder = join(dir, 'drizzle');
  cpSync(MIGRATIONS_FOLDER, folder, { recursive: true });
  const journalPath = join(folder, 'meta', '_journal.json');
  const journal = JSON.parse(readFileSync(journalPath, 'utf8')) as { entries: unknown[] };
  journal.entries = journal.entries.slice(0, count);
  writeFileSync(journalPath, JSON.stringify(journal));
  return {
    folder,
    cleanup: () => {
      rmSync(dir, { recursive: true, force: true });
    },
  };
}

describe('migrations', () => {
  it('aplicam em banco limpo, inclusive com execuções concorrentes, e reexecutar não muda nada', async () => {
    const pools = [
      createPool({ connectionString: url, max: 2 }),
      createPool({ connectionString: url, max: 2 }),
    ];
    try {
      await Promise.all(pools.map((pool) => runMigrations(pool)));
      const [first] = pools;
      if (!first) throw new Error('no pool');
      const before = await first.query(
        'SELECT count(*)::int AS n FROM drizzle.__drizzle_migrations',
      );
      await runMigrations(first);
      const after = await first.query(
        'SELECT count(*)::int AS n FROM drizzle.__drizzle_migrations',
      );
      expect(after.rows[0]).toEqual(before.rows[0]);
      expect((before.rows[0] as { n: number }).n).toBeGreaterThanOrEqual(2);
    } finally {
      await Promise.all(pools.map((pool) => pool.end()));
    }
  });

  it('constraints e triggers do schema valem no PostgreSQL', async () => {
    const pool = createPool({ connectionString: url, max: 1 });
    try {
      await runMigrations(pool);
      await pool.query(
        `INSERT INTO "user" (id, name, email, email_verified, updated_at) VALUES ('u1', 'Um', 'um@exemplo.test', true, now())`,
      );

      await expect(
        pool.query(
          `INSERT INTO user_profiles (user_id, display_name, phone_e164) VALUES ('u1', 'Um', '19999990000')`,
        ),
      ).rejects.toThrow(/user_profiles_phone_e164_check/);
      await expect(
        pool.query(
          `INSERT INTO user_profiles (user_id, display_name, quiet_hours_start_local, quiet_hours_end_local) VALUES ('u1', 'Um', '08:00', '08:00')`,
        ),
      ).rejects.toThrow(/user_profiles_quiet_hours_check/);
      await expect(
        pool.query(
          `INSERT INTO user_profiles (user_id, display_name) VALUES ('nao-existe', 'Fantasma')`,
        ),
      ).rejects.toThrow(/foreign key/);

      await pool.query(`INSERT INTO user_profiles (user_id, display_name) VALUES ('u1', 'Um')`);
      const profile = await pool.query(
        `SELECT timezone, locale, quiet_hours_start_local::text AS s, quiet_hours_end_local::text AS e FROM user_profiles`,
      );
      expect(profile.rows[0]).toEqual({
        timezone: 'America/Sao_Paulo',
        locale: 'pt-BR',
        s: '20:00:00',
        e: '08:00:00',
      });

      await expect(
        pool.query(
          `INSERT INTO audit_logs (actor_type, actor_user_id, action, target_type, target_id) VALUES ('system', 'u1', 'x', 't', '1')`,
        ),
      ).rejects.toThrow(/audit_logs_actor_check/);
      await pool.query(
        `INSERT INTO audit_logs (actor_type, action, target_type, target_id) VALUES ('system', 'seed_run', 'database', 'local')`,
      );
      await expect(pool.query(`UPDATE audit_logs SET reason = 'alterado'`)).rejects.toThrow(
        /append-only/,
      );
      await expect(pool.query(`DELETE FROM audit_logs`)).rejects.toThrow(/append-only/);
      await expect(pool.query(`TRUNCATE audit_logs`)).rejects.toThrow(/append-only/);

      await pool.query(`INSERT INTO admin_role_assignments (user_id, role) VALUES ('u1', 'admin')`);
      await expect(
        pool.query(`INSERT INTO admin_role_assignments (user_id, role) VALUES ('u1', 'admin')`),
      ).rejects.toThrow(/admin_role_assignments_user_role_key/);
    } finally {
      await pool.end();
    }
  });

  it('upgrade: banco na versão anterior com dados recebe as migrations novas sem perder linhas', async () => {
    const pool = createPool({ connectionString: upgradeUrl, max: 1 });
    const previous = migrationsUpTo(1);
    try {
      await runMigrations(pool, previous.folder);
      await pool.query(
        `INSERT INTO "user" (id, name, email, email_verified, updated_at) VALUES ('u1', 'Um', 'um@exemplo.test', true, now())`,
      );
      await pool.query(
        `INSERT INTO audit_logs (actor_type, action, target_type, target_id) VALUES ('system', 'seed_run', 'database', 'local')`,
      );
      // Antes da 0001 a tabela ainda aceita UPDATE: é o estado anterior real.
      await pool.query(`UPDATE audit_logs SET reason = 'antes do upgrade'`);

      await runMigrations(pool);

      const rows = await pool.query(`SELECT reason FROM audit_logs`);
      expect(rows.rows).toEqual([{ reason: 'antes do upgrade' }]);
      expect((await pool.query(`SELECT count(*)::int AS n FROM "user"`)).rows[0]).toEqual({ n: 1 });
      await expect(pool.query(`UPDATE audit_logs SET reason = 'depois'`)).rejects.toThrow(
        /append-only/,
      );
    } finally {
      previous.cleanup();
      await pool.end();
    }
  });

  it('a conexão força TimeZone=UTC', async () => {
    const pool = createPool({ connectionString: url, max: 1 });
    try {
      const res = await pool.query('SHOW TimeZone');
      expect(res.rows[0]).toEqual({ TimeZone: 'UTC' });
    } finally {
      await pool.end();
    }
  });
});

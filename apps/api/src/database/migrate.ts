/**
 * Runner controlado (one-shot) de migrations: `pnpm --filter @bora-marca/api db:migrate` ou `make dev`.
 * Lê só DATABASE_URL; não precisa dos segredos de auth. Não imprime a URL (pode conter senha).
 */
import { createPool } from './client.js';
import { runMigrations } from './migrations.js';

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('ERRO: DATABASE_URL não definido. Copie .env.example para .env (make setup).');
  process.exit(1);
}

const pool = createPool({ connectionString: url, max: 2, applicationName: 'bora-marca-migrate' });
const started = Date.now();
try {
  await runMigrations(pool);
  console.log(`Migrations aplicadas (${String(Date.now() - started)} ms).`);
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`ERRO ao aplicar migrations: ${message}`);
  process.exitCode = 1;
} finally {
  await pool.end();
}

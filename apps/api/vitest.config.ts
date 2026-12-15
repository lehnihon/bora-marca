import { defineConfig } from 'vitest/config';

/**
 * Unitários (src/**) e integração HTTP/PostgreSQL (test/**). A integração exige PostgreSQL real
 * (TEST_DATABASE_URL ou DATABASE_URL): o global setup cria um banco descartável, aplica as migrations e o apaga.
 * Sem banco, a suíte falha em vez de pular (sem sucesso falso).
 */
export default defineConfig({
  test: {
    environment: 'node',
    globals: false,
    include: ['src/**/*.test.ts', 'test/**/*.test.ts'],
    globalSetup: ['test/global-setup.ts'],
    testTimeout: 30_000,
    hookTimeout: 60_000,
    passWithNoTests: false,
  },
});

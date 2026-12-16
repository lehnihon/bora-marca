import { defineConfig } from 'vitest/config';

/** Integração distribuída: exige PostgreSQL e Redis reais (`REDIS_URL`). Sem eles a suíte falha, não pula. */
export default defineConfig({
  test: {
    environment: 'node',
    globals: false,
    include: ['test-queue/**/*.test.ts'],
    globalSetup: ['test/global-setup.ts'],
    testTimeout: 60_000,
    hookTimeout: 60_000,
    passWithNoTests: false,
  },
});

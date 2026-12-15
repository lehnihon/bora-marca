import { defineConfig } from 'vitest/config';

import { nodeTestConfig } from '@bora-marca/config/vitest';

export default defineConfig({
  test: {
    ...nodeTestConfig.test,
    include: ['test/**/*.test.{ts,tsx}'],
    environment: 'happy-dom',
    pool: 'vmThreads',
    // Testes de estrutura leem o código-fonte; sob builds paralelos no turbo o I/O passa de 5s.
    testTimeout: 30_000,
    setupFiles: ['test/setup.ts'],
  },
});

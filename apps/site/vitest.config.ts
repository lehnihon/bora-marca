import { defineConfig } from 'vitest/config';

import { nodeTestConfig } from '@bora-marca/config/vitest';

// Os testes leem a saída pré-renderizada de `next build` (static-first), sem servidor.
export default defineConfig({
  test: { ...nodeTestConfig.test, include: ['test/**/*.test.ts'] },
});

import { defineConfig } from 'vitest/config';

import { nodeTestConfig } from '@bora-marca/config/vitest';

export default defineConfig({
  test: { ...nodeTestConfig.test, include: ['test/**/*.test.ts'] },
});

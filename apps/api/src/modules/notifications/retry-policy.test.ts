import { describe, expect, it } from 'vitest';

import { backoffMs, maxAttempts } from './retry-policy.js';

describe('política de repetição', () => {
  it('cabe na janela mesmo no pior caso', () => {
    for (const [critical, window] of [
      [true, 30],
      [false, 15],
    ] as const) {
      let total = 0;
      for (let attempt = 1; attempt < maxAttempts(critical); attempt += 1) {
        total += backoffMs(attempt, 1);
      }
      expect(total / 60_000).toBeLessThanOrEqual(window);
    }
  });
});

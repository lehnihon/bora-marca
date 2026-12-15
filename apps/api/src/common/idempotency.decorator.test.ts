import { describe, expect, it } from 'vitest';

import { parseIdempotencyKey } from './idempotency.decorator.js';

describe('parseIdempotencyKey', () => {
  it('aceita chave válida', () => {
    expect(parseIdempotencyKey('consent-0001')).toBe('consent-0001');
  });

  it('recusa ausente ou curta com 422 global', () => {
    for (const raw of [undefined, 'curta']) {
      expect(() => parseIdempotencyKey(raw)).toThrow(
        expect.objectContaining({
          code: 'validation_failed',
          fieldErrors: [expect.objectContaining({ path: '', code: 'idempotency_key' })],
        }),
      );
    }
  });
});

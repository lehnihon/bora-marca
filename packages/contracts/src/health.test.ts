import { describe, expect, it } from 'vitest';

import { healthResponseSchema } from './health.js';

describe('healthResponseSchema', () => {
  it('aceita uma resposta válida', () => {
    const parsed = healthResponseSchema.parse({
      status: 'ok',
      service: 'api',
      timestamp: '2026-12-14T21:00:00.000Z',
    });
    expect(parsed.status).toBe('ok');
  });

  it('rejeita status desconhecido', () => {
    const result = healthResponseSchema.safeParse({
      status: 'fine',
      service: 'api',
      timestamp: '2026-12-14T21:00:00.000Z',
    });
    expect(result.success).toBe(false);
  });

  it('rejeita timestamp que não seja ISO 8601', () => {
    const result = healthResponseSchema.safeParse({
      status: 'ok',
      service: 'api',
      timestamp: 'ontem',
    });
    expect(result.success).toBe(false);
  });

  it('rejeita service vazio', () => {
    const result = healthResponseSchema.safeParse({
      status: 'ok',
      service: '',
      timestamp: '2026-12-14T21:00:00.000Z',
    });
    expect(result.success).toBe(false);
  });
});

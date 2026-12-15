import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { dataEnvelopeSchema, pageEnvelopeSchema } from './envelope.js';
import { apiErrorSchema } from './errors.js';

const item = z.object({ id: z.string() });

describe('envelope de sucesso', () => {
  it('aceita recurso único com meta.requestId', () => {
    expect(
      dataEnvelopeSchema(item).safeParse({ data: { id: 'a' }, meta: { requestId: 'req-1' } })
        .success,
    ).toBe(true);
  });

  it('exige requestId', () => {
    expect(dataEnvelopeSchema(item).safeParse({ data: { id: 'a' }, meta: {} }).success).toBe(false);
  });

  it('aceita página com cursor e recusa página sem meta.page', () => {
    const page = pageEnvelopeSchema(item);
    expect(
      page.safeParse({
        data: [{ id: 'a' }],
        meta: { requestId: 'req-1', page: { limit: 20, nextCursor: null, hasMore: false } },
      }).success,
    ).toBe(true);
    expect(page.safeParse({ data: [], meta: { requestId: 'req-1' } }).success).toBe(false);
  });

  it('sucesso e erro não se confundem', () => {
    const error = { error: { code: 'not_found', message: 'x', requestId: 'req-1' } };
    expect(dataEnvelopeSchema(item).safeParse(error).success).toBe(false);
    expect(apiErrorSchema.safeParse({ data: { id: 'a' }, meta: { requestId: 'r' } }).success).toBe(
      false,
    );
  });
});

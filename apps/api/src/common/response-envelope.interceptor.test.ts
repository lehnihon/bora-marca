import { describe, expect, it } from 'vitest';

import { decodeCursor } from './cursor.js';
import { PageResult, toPage } from './page.js';
import { toEnvelope } from './response-envelope.interceptor.js';

const row = (n: number) => ({
  at: new Date(Date.UTC(2026, 11, 15, 12, n)),
  id: `00000000-0000-4000-8000-00000000000${String(n)}`,
});

describe('toEnvelope', () => {
  it('envelopa recurso único com requestId', () => {
    expect(toEnvelope({ id: 'a' }, 'req-1')).toEqual({
      data: { id: 'a' },
      meta: { requestId: 'req-1' },
    });
  });

  it('resposta vazia vira data null, nunca corpo sem envelope', () => {
    expect(toEnvelope(undefined, 'req-1')).toEqual({ data: null, meta: { requestId: 'req-1' } });
  });

  it('PageResult vira lista com meta.page', () => {
    const page = new PageResult([{ id: 'a' }], { limit: 1, nextCursor: 'c', hasMore: true });
    expect(toEnvelope(page, 'req-1')).toEqual({
      data: [{ id: 'a' }],
      meta: { requestId: 'req-1', page: { limit: 1, nextCursor: 'c', hasMore: true } },
    });
  });
});

describe('toPage', () => {
  it('usa a linha excedente só para hasMore e aponta o cursor para a última devolvida', () => {
    const page = toPage([row(1), row(2), row(3)], 2, (r) => r);
    expect(page.items).toHaveLength(2);
    expect(page.page.hasMore).toBe(true);
    expect(decodeCursor(page.page.nextCursor ?? '')).toEqual(row(2));
  });

  it('última página não tem cursor', () => {
    expect(toPage([row(1)], 2, (r) => r).page).toEqual({
      limit: 2,
      nextCursor: null,
      hasMore: false,
    });
  });

  it('map preserva os metadados', () => {
    const page = toPage([row(1), row(2)], 1, (r) => r).map((r) => r.id);
    expect(page.items).toEqual([row(1).id]);
    expect(page.page.hasMore).toBe(true);
  });
});

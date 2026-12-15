import type { PageMeta } from '@bora-marca/contracts';

import { type CursorKey, encodeCursor } from './cursor.js';

/**
 * Resultado paginado devolvido por services/controllers de listagem. O `ResponseEnvelopeInterceptor` o reconhece e
 * gera `{ data: items, meta: { requestId, page } }` (ADR 0015); ninguém monta o envelope à mão.
 */
export class PageResult<T> {
  constructor(
    readonly items: readonly T[],
    readonly page: PageMeta,
  ) {}

  map<U>(fn: (item: T) => U): PageResult<U> {
    return new PageResult(this.items.map(fn), this.page);
  }
}

/**
 * Converte as linhas de uma query `LIMIT limit + 1` (o excedente só indica que há mais) em `PageResult`, com
 * cursor da última linha devolvida.
 */
export function toPage<Row>(
  rows: readonly Row[],
  limit: number,
  cursorKeyOf: (row: Row) => CursorKey,
): PageResult<Row> {
  const items = rows.slice(0, limit);
  const hasMore = rows.length > limit;
  const last = items.at(-1);
  return new PageResult(items, {
    limit,
    hasMore,
    nextCursor: hasMore && last ? encodeCursor(cursorKeyOf(last)) : null,
  });
}

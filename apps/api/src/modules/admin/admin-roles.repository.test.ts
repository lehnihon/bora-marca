import { describe, expect, it } from 'vitest';

import { decodeCursor } from './admin-roles.repository.js';

describe('decodeCursor', () => {
  it('lê cursor válido', () => {
    const cursor = Buffer.from(
      JSON.stringify(['2026-12-14T21:00:00.000Z', '7f1f2b0a-1111-4222-8333-944455556666']),
    ).toString('base64url');
    expect(decodeCursor(cursor)?.id).toBe('7f1f2b0a-1111-4222-8333-944455556666');
  });

  it('recusa conteúdo adulterado', () => {
    for (const raw of [
      'adulterado',
      Buffer.from('["x","y"]').toString('base64url'),
      Buffer.from('{}').toString('base64url'),
    ]) {
      expect(decodeCursor(raw)).toBeNull();
    }
  });
});

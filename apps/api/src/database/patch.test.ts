import { describe, expect, it } from 'vitest';

import { definedFields } from './patch.js';

describe('definedFields', () => {
  it('remove undefined e preserva null e valores falsy', () => {
    expect(definedFields({ a: undefined, b: null, c: '', d: 0, e: 'x' })).toEqual({
      b: null,
      c: '',
      d: 0,
      e: 'x',
    });
  });
});

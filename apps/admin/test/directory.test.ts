import { describe, expect, it } from 'vitest';

import { cityFormSchema, toCategory } from '../screens/catalog/directory-forms';

describe('cidades e categorias', () => {
  it('manda categoria principal como parentId nulo', () => {
    expect(toCategory({ kind: 'service', name: 'Jardim', slug: 'jardim', parentId: '' })).toEqual({
      kind: 'service',
      name: 'Jardim',
      slug: 'jardim',
      parentId: null,
    });
  });

  it('recusa tipo vazio, slug com espaço e UF inválida', () => {
    expect(() => toCategory({ kind: '', name: 'Jardim', slug: 'jardim', parentId: '' })).toThrow();
    expect(() => toCategory({ kind: 'service', name: 'A b', slug: 'a b', parentId: '' })).toThrow();
    expect(cityFormSchema.safeParse({ name: 'X Y', slug: 'x-y', stateCode: 'sp' }).success).toBe(
      false,
    );
  });
});

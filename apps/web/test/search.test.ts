import { describe, expect, it } from 'vitest';

import { categoryOptions } from '../lib/category-options';
import { parseSearchParams, searchHref } from '../screens/search/search-params';

const id = '00000000-0000-4000-8000-000000000000';

describe('estado da busca na URL', () => {
  it('descarta valores malformados', () => {
    expect(
      parseSearchParams({ city: 'socorro', category: '../admin', neighborhood: ['centro', 'x'] }),
    ).toEqual({
      city: 'socorro',
      q: undefined,
      category: undefined,
      neighborhood: 'centro',
      cursor: undefined,
    });
  });

  it('mantém o texto buscado e ignora o curto demais', () => {
    expect(parseSearchParams({ q: '  troca de disjuntor ' }).q).toBe('troca de disjuntor');
    expect(parseSearchParams({ q: 'a' }).q).toBeUndefined();
    expect(searchHref({ q: 'ar condicionado' })).toBe('/search?q=ar+condicionado');
  });

  it('monta a URL só com o que foi escolhido', () => {
    expect(searchHref({})).toBe('/search');
    expect(searchHref({ city: 'socorro', neighborhood: 'centro' })).toBe(
      '/search?city=socorro&neighborhood=centro',
    );
  });
});

describe('opções de categoria', () => {
  it('lista a filha logo abaixo da mãe, com o nome dela', () => {
    const category = (slug: string, name: string, parentSlug: string | null) => ({
      id,
      slug,
      name,
      parentSlug,
    });
    expect(
      categoryOptions([
        category('eletrica', 'Elétrica', 'reformas'),
        category('beleza', 'Beleza', null),
        category('reformas', 'Reformas', null),
      ]).map((option) => option.label),
    ).toEqual(['Beleza', 'Reformas', 'Reformas › Elétrica']);
  });
});

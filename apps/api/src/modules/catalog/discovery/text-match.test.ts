import { describe, expect, it } from 'vitest';

import { searchTerms, textMatch } from './text-match.js';

const business = {
  name: 'Elétrica Exemplo',
  offer: ['Troca de disjuntor'],
  description: 'Atende no fim de semana.',
};
const score = (query: string) => textMatch(searchTerms(query), business);

describe('busca textual', () => {
  it('ignora acentos, caixa e palavras de ligação', () => {
    expect(score('ELETRICA')).toBe(1);
    expect(score('troca do disjuntor')).toBe(0.8);
  });

  it('pesa nome acima da oferta e oferta acima da descrição', () => {
    expect([score('exemplo'), score('disjuntor'), score('semana')]).toEqual([1, 0.8, 0.6]);
  });

  it('exige todos os termos e casa só o começo da palavra', () => {
    expect(score('disjuntor chuveiro')).toBe(0);
    expect(score('juntor')).toBe(0);
    expect(score('!!')).toBe(0);
  });
});

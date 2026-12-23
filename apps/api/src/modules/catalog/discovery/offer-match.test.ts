import { describe, expect, it } from 'vitest';

import { matchesOffer, type OfferedItems } from './offer-match.js';

const none: OfferedItems = { items: [], takesQuotes: false };
const scheduled = { action: 'book', priceType: 'fixed' };
const order = { action: 'order', priceType: 'on_request' };

describe('filtro por tipo e preço', () => {
  it('sem filtro, todos passam', () => {
    expect(matchesOffer(none, undefined, undefined)).toBe(true);
  });

  it('separa as ações', () => {
    const shop = { ...none, items: [scheduled, order] };
    expect(matchesOffer(shop, 'book', undefined)).toBe(true);
    expect(matchesOffer(shop, 'order', undefined)).toBe(true);
    expect(matchesOffer(shop, 'quote', undefined)).toBe(false);
  });

  it('o preço vale para a ação pedida', () => {
    const shop = { ...none, items: [scheduled, order] };
    expect(matchesOffer(shop, undefined, 'informed')).toBe(true);
    expect(matchesOffer(shop, 'order', 'informed')).toBe(false);
    expect(matchesOffer(shop, 'order', 'on_request')).toBe(true);
    expect(matchesOffer(shop, 'book', 'on_request')).toBe(false);
  });

  it('perfil sem itens é orçamento sob consulta, nunca preço informado', () => {
    const quotes = { ...none, takesQuotes: true };
    expect(matchesOffer(quotes, 'quote', undefined)).toBe(true);
    expect(matchesOffer(quotes, undefined, 'on_request')).toBe(true);
    expect(matchesOffer(quotes, undefined, 'informed')).toBe(false);
    expect(matchesOffer(quotes, 'order', undefined)).toBe(false);
  });
});

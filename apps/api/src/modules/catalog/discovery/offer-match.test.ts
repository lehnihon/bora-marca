import { describe, expect, it } from 'vitest';

import { matchesOffer, type OfferedItems } from './offer-match.js';

const none: OfferedItems = { services: [], products: [], takesQuotes: false };
const scheduled = { bookingMode: 'scheduled', priceType: 'fixed' };
const preorder = { productKind: 'preorder', priceType: 'on_request' };

describe('filtro por tipo e preço', () => {
  it('sem filtro, todos passam', () => {
    expect(matchesOffer(none, undefined, undefined)).toBe(true);
  });

  it('separa os tipos de oferta', () => {
    const shop = { ...none, services: [scheduled], products: [preorder] };
    expect(matchesOffer(shop, 'scheduled_service', undefined)).toBe(true);
    expect(matchesOffer(shop, 'preorder', undefined)).toBe(true);
    expect(matchesOffer(shop, 'product', undefined)).toBe(false);
    expect(matchesOffer(shop, 'quote_service', undefined)).toBe(false);
  });

  it('o preço vale para o tipo pedido', () => {
    const shop = { ...none, services: [scheduled], products: [preorder] };
    expect(matchesOffer(shop, undefined, 'informed')).toBe(true);
    expect(matchesOffer(shop, 'preorder', 'informed')).toBe(false);
    expect(matchesOffer(shop, 'preorder', 'on_request')).toBe(true);
    expect(matchesOffer(shop, 'scheduled_service', 'on_request')).toBe(false);
  });

  it('perfil sem itens é orçamento sob consulta, nunca preço informado', () => {
    const quotes = { ...none, takesQuotes: true };
    expect(matchesOffer(quotes, 'quote_service', undefined)).toBe(true);
    expect(matchesOffer(quotes, undefined, 'on_request')).toBe(true);
    expect(matchesOffer(quotes, undefined, 'informed')).toBe(false);
    expect(matchesOffer(quotes, 'product', undefined)).toBe(false);
  });
});

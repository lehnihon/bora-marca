import { createOrderSchema, type ShopProduct } from '@bora-marca/contracts';
import { beforeEach, describe, expect, it } from 'vitest';

import {
  addToCart,
  clearCart,
  getCart,
  removeFromCart,
  replaceCart,
  subscribeCart,
} from '../screens/orders/cart-store';
import { type CartLine, orderTotal, toCreateOrder, whatsappMessage } from '../screens/orders/cart';
import { addInitialValues, addSchema, groupField } from '../screens/orders/order-forms';

const id = (n: number) => `00000000-0000-4000-8000-00000000000${String(n)}`;
const product: ShopProduct = {
  id: id(1),
  name: 'Bolo',
  description: null,
  priceType: 'fixed',
  priceMinMinor: 4000,
  priceMaxMinor: null,
  priceNote: null,
  productKind: 'product',
  fulfillmentMode: 'both',
  minimumLeadTimeMinutes: 0,
  optionGroups: [
    {
      id: id(2),
      name: 'Tamanho',
      minSelections: 1,
      maxSelections: 1,
      options: [{ id: id(3), name: 'Grande', additionalPriceMinor: 500 }],
    },
  ],
};
const fixed: CartLine = { product, quantity: 2, optionIds: [id(3)] };
const unpriced: CartLine = {
  product: {
    ...product,
    name: 'Torta',
    priceType: 'on_request',
    priceMinMinor: null,
    optionGroups: [],
  },
  quantity: 1,
  optionIds: [],
};
const details = { fulfillment: 'delivery' as const, district: 'Centro', notes: '' };

describe('carrinho', () => {
  it('soma adicionais e só registra pedido quando tudo tem preço', () => {
    expect(orderTotal([fixed])).toBe(9000);
    expect(orderTotal([fixed, unpriced])).toBeNull();
    const body = toCreateOrder('negocio', [fixed], {
      requestedAt: '2030-01-20T10:00',
      paymentMethod: 'pix',
      notes: null,
    });
    expect(createOrderSchema.parse(body).expectedTotalMinor).toBe(9000);
  });

  it('a mensagem marca o que está a confirmar e leva o bairro', () => {
    const message = whatsappMessage({ businessName: 'Doces' }, [fixed, unpriced], details);
    expect(message).toContain('2x Bolo (Grande)');
    expect(message).toContain('1x Torta: valor a confirmar');
    expect(message).toContain('entrega no bairro Centro');
  });

  it('exige a opção obrigatória', () => {
    const schema = addSchema(product);
    const empty = addInitialValues(product);
    expect(schema.safeParse(empty).success).toBe(false);
    expect(schema.safeParse({ ...empty, [groupField(id(2))]: id(3) }).success).toBe(true);
  });
});

describe('carrinho de um fornecedor por vez', () => {
  const a = { businessSlug: 'doces-a', businessName: 'Doces A' };
  const b = { businessSlug: 'doces-b', businessName: 'Doces B' };
  const line = { product, quantity: 1, optionIds: [] };

  beforeEach(() => {
    clearCart();
  });

  it('acumula itens do mesmo fornecedor', () => {
    expect(addToCart(a, line).status).toBe('added');
    expect(addToCart(a, line).status).toBe('added');
    expect(getCart()?.lines).toHaveLength(2);
  });

  it('item de outro fornecedor pede decisão e não muda o carrinho', () => {
    addToCart(a, line);
    const result = addToCart(b, line);
    expect(result.status).toBe('needs_decision');
    if (result.status === 'needs_decision') expect(result.current.businessSlug).toBe('doces-a');
    expect(getCart()?.businessSlug).toBe('doces-a');
    expect(getCart()?.lines).toHaveLength(1);
  });

  it('trocar esvazia o anterior e deixa só o item novo; nada se mistura', () => {
    addToCart(a, line);
    addToCart(a, line);
    replaceCart(b, line);
    expect(getCart()?.businessSlug).toBe('doces-b');
    expect(getCart()?.lines).toHaveLength(1);
  });

  it('remover o último item esvazia o carrinho e libera outro fornecedor', () => {
    addToCart(a, line);
    const key = getCart()?.lines[0]?.key ?? -1;
    removeFromCart(key);
    expect(getCart()).toBeNull();
    expect(addToCart(b, line).status).toBe('added');
  });

  it('avisa quem acompanha o carrinho a cada mudança', () => {
    const seen: (string | undefined)[] = [];
    const stop = subscribeCart(() => seen.push(getCart()?.businessSlug));
    addToCart(a, line);
    replaceCart(b, line);
    clearCart();
    stop();
    addToCart(a, line);
    expect(seen).toEqual(['doces-a', 'doces-b', undefined]);
  });
});

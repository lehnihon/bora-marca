import { createOrderSchema, type ShopItem } from '@bora-marca/contracts';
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
import { addSchema } from '../screens/orders/order-forms';

const item: ShopItem = {
  id: '00000000-0000-4000-8000-000000000001',
  name: 'Bolo',
  description: null,
  priceType: 'fixed',
  priceMinMinor: 4000,
  priceMaxMinor: null,
  priceNote: null,
};
const fixed: CartLine = { item, quantity: 2 };
const unpriced: CartLine = {
  item: { ...item, name: 'Torta', priceType: 'on_request', priceMinMinor: null },
  quantity: 1,
};
const details = { fulfillment: 'delivery' as const, district: 'Centro', notes: '' };

describe('carrinho', () => {
  it('soma as quantidades e só registra pedido quando tudo tem preço', () => {
    expect(orderTotal([fixed])).toBe(8000);
    expect(orderTotal([fixed, unpriced])).toBeNull();
    const body = toCreateOrder('negocio', [fixed], {
      requestedAt: '2030-01-20T10:00',
      paymentMethod: 'pix',
      notes: null,
    });
    expect(createOrderSchema.parse(body).expectedTotalMinor).toBe(8000);
  });

  it('a mensagem marca o que está a confirmar e leva o bairro', () => {
    const message = whatsappMessage({ businessName: 'Doces' }, [fixed, unpriced], details);
    expect(message).toContain('2x Bolo');
    expect(message).toContain('1x Torta: valor a confirmar');
    expect(message).toContain('entrega no bairro Centro');
  });

  it('limita a quantidade', () => {
    expect(addSchema.safeParse({ quantity: '' }).success).toBe(false);
    expect(addSchema.safeParse({ quantity: 100 }).success).toBe(false);
    expect(addSchema.safeParse({ quantity: 2 }).success).toBe(true);
  });
});

describe('carrinho de um fornecedor por vez', () => {
  const a = { businessSlug: 'doces-a', businessName: 'Doces A' };
  const b = { businessSlug: 'doces-b', businessName: 'Doces B' };
  const line = { item, quantity: 1 };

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

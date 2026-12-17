import { describe, expect, it } from 'vitest';

import { orderActions } from './order-lifecycle.js';
import { priceItems } from './order-pricing.js';
import type { ProductRow } from './order.repository.js';

const product = (patch: Partial<ProductRow> = {}) =>
  ({
    id: 'p1',
    name: 'Bolo',
    priceType: 'fixed',
    priceMinMinor: 1000,
    fulfillmentMode: 'both',
    preparationMinutes: 30,
    ...patch,
  }) as ProductRow;
const groups = [{ id: 'g1', productId: 'p1', minSelections: 1, maxSelections: 1 }];
const options = [
  { id: 'o1', groupId: 'g1', name: 'Grande', additionalPriceMinor: 250 },
  { id: 'o2', groupId: 'g1', name: 'Pequeno', additionalPriceMinor: 0 },
  { id: 'o3', groupId: 'outro', name: 'Alheio', additionalPriceMinor: 0 },
];
const item = (optionIds: string[], quantity = 3) => [{ productId: 'p1', quantity, optionIds }];

describe('cálculo do pedido', () => {
  it('soma o adicional por unidade', () => {
    expect(priceItems(item(['o1']), [product()], groups, options).subtotalMinor).toBe(3750);
  });

  it('recusa opção faltando, sobrando ou de outro produto', () => {
    for (const ids of [[], ['o1', 'o2'], ['o3']]) {
      expect(() => priceItems(item(ids), [product()], groups, options)).toThrow();
    }
  });

  it('item sem preço fixo ou só para entrega não vira pedido interno', () => {
    for (const patch of [{ priceType: 'from' }, { fulfillmentMode: 'delivery' }] as const) {
      expect(() => priceItems(item(['o1']), [product(patch)], groups, options)).toThrow();
    }
  });
});

describe('ações do pedido', () => {
  const facts = { paymentPending: true, disputed: false };

  it('o cliente cancela até o preparo; pronto, só o negócio', () => {
    expect(orderActions('customer', { ...facts, status: 'preparing' })).toContain('cancel');
    expect(orderActions('customer', { ...facts, status: 'ready_for_pickup' })).not.toContain(
      'cancel',
    );
    expect(orderActions('provider', { ...facts, status: 'ready_for_pickup' })).toEqual([
      'complete',
      'cancel',
    ]);
  });

  it('passado o prazo de resposta, o negócio não confirma nem recusa; o cliente ainda cancela', () => {
    const waiting = { ...facts, status: 'pending_provider' as const };
    expect(orderActions('provider', waiting)).toEqual(['confirm', 'reject']);
    expect(orderActions('provider', { ...waiting, answerExpired: true })).toEqual([]);
    expect(orderActions('customer', { ...waiting, answerExpired: true })).toContain('cancel');
  });
});

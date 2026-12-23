import { describe, expect, it } from 'vitest';

import { orderActions } from './order-lifecycle.js';
import { priceItems } from './order-pricing.js';
import type { CatalogRow } from './order.repository.js';

const catalog = (patch: Partial<CatalogRow> = {}) =>
  ({ id: 'p1', name: 'Bolo', priceType: 'fixed', priceMinMinor: 1000, ...patch }) as CatalogRow;
const lines = [{ itemId: 'p1', quantity: 3 }];

describe('cálculo do pedido', () => {
  it('multiplica o preço pela quantidade', () => {
    expect(priceItems(lines, [catalog()]).subtotalMinor).toBe(3000);
  });

  it('item sem preço fixo ou fora do catálogo não vira pedido interno', () => {
    expect(() => priceItems(lines, [catalog({ priceType: 'from' })])).toThrow();
    expect(() => priceItems(lines, [])).toThrow();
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

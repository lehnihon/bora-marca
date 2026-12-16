import { describe, expect, it } from 'vitest';

import { actionsFor, type LifecycleFacts } from './request-lifecycle.js';

const facts = (patch: Partial<LifecycleFacts> = {}): LifecycleFacts => ({
  status: 'submitted',
  context: 'general',
  onTheWay: false,
  arrived: false,
  hasOpenQuote: false,
  paymentPending: true,
  disputed: false,
  ...patch,
});

describe('ações do pedido', () => {
  it('sem proposta o cliente só cancela; o negócio propõe ou recusa', () => {
    expect(actionsFor('customer', facts())).toEqual(['cancel']);
    expect(actionsFor('provider', facts())).toEqual(['quote', 'decline']);
  });

  it('deslocamento só existe em atendimento com endereço, e a chegada vem depois', () => {
    expect(actionsFor('provider', facts({ status: 'accepted' }))).not.toContain('on_the_way');
    const visit = facts({ status: 'accepted', context: 'home_service' });
    expect(actionsFor('provider', visit)).toContain('on_the_way');
    expect(actionsFor('provider', { ...visit, onTheWay: true })).toContain('arrive');
  });

  it('estados finais não têm ação além de pagamento e contestação', () => {
    for (const status of ['declined', 'cancelled', 'expired'] as const) {
      expect(actionsFor('customer', facts({ status }))).toEqual([]);
      expect(actionsFor('provider', facts({ status }))).toEqual([]);
    }
    expect(actionsFor('provider', facts({ status: 'completed' }))).toEqual(['dispute']);
    expect(actionsFor('customer', facts({ status: 'completed', disputed: true }))).toEqual([
      'report_paid',
    ]);
  });
});

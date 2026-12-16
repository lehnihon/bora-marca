import { describe, expect, it } from 'vitest';

import { allowedActions } from './lifecycle.js';

const base = {
  status: 'pending_provider' as const,
  role: 'customer' as const,
  startsAt: new Date('2027-01-18T12:00:00Z'),
  now: new Date('2027-01-17T12:00:00Z'),
  proposalByOther: false,
  hasStaff: true,
  disputed: false,
  paymentPending: true,
};

describe('ações do agendamento', () => {
  it('cliente não confirma o próprio pedido', () => {
    expect(allowedActions(base)).toEqual(['cancel', 'reschedule']);
    expect(allowedActions({ ...base, status: 'confirmed' })).toContain('report_paid');
    expect(allowedActions({ ...base, role: 'provider' })).toContain('confirm');
  });

  it('ausência só pode ser marcada depois do horário', () => {
    const confirmed = { ...base, status: 'confirmed' as const, role: 'provider' as const };
    expect(allowedActions(confirmed)).not.toContain('no_show');
    expect(allowedActions({ ...confirmed, now: base.startsAt })).toContain('no_show');
  });

  it('estado final não anda', () => {
    expect(allowedActions({ ...base, status: 'cancelled' })).toEqual([]);
  });
});

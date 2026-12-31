import { describe, expect, it } from 'vitest';

import { businessMode } from '../lib/business-mode';
import { todaySummary } from '../screens/business/today';

const id = '11111111-1111-4111-8111-111111111111';

describe('modo profissional', () => {
  it('só as telas de um negócio trocam as abas', () => {
    expect(businessMode('/business')).toBeNull();
    expect(businessMode('/appointments')).toBeNull();
    expect(businessMode(`/business/${id}`)).toEqual({ businessId: id, area: '' });
    expect(businessMode(`/business/${id}/items/new`)?.area).toBe('items');
    expect(businessMode(`/business/${id}/promotions/new`)?.area).toBe('promotions');
    expect(businessMode(`/business/${id}/opportunities`)?.area).toBe('');
    expect(businessMode(`/business/${id}/requests`)?.area).toBe('');
    expect(businessMode(`/business/${id}/hours`)?.area).toBe('');
  });

  it('separa o próximo atendimento e ignora cancelados', () => {
    const item = (status: string, hour: string) => ({
      status,
      startsAt: `2026-12-22T${hour}:00:00Z`,
      endsAt: `2026-12-22T${hour}:40:00Z`,
    });
    const agenda = {
      appointments: [
        item('confirmed', '18'),
        item('completed', '12'),
        item('cancelled', '16'),
        item('confirmed', '17'),
      ],
    } as unknown as Parameters<typeof todaySummary>[0];
    const summary = todaySummary(agenda, [], new Date('2026-12-22T15:00:00Z'));
    expect(summary.total).toBe(3);
    expect(summary.next?.startsAt).toContain('T17');
    expect(summary.later).toHaveLength(1);
  });
});

import { describe, expect, it } from 'vitest';

import { parseAgendaQuery } from '../screens/appointments/agenda-query';
import { agendaRange } from '../screens/appointments/agenda-range';
import { confirmFormSchema, toLocalStart } from '../screens/appointments/booking-forms';

describe('agenda', () => {
  it('semana começa na segunda e o mês cobre fevereiro inteiro', () => {
    expect(agendaRange('week', '2027-01-03')).toMatchObject({ from: '2026-12-28', days: 7 });
    expect(agendaRange('month', '2027-02-15')).toEqual({
      from: '2027-02-01',
      days: 28,
      previous: '2027-01-01',
      next: '2027-03-01',
    });
  });

  it('parâmetro estranho na URL cai no padrão', () => {
    const query = parseAgendaQuery({ view: 'year', date: 'ontem', staffId: 'x', status: 'paid' });
    expect(query).toMatchObject({ view: 'week', filters: { staffId: '', status: '' } });
  });

  it('exige horário e forma de pagamento e monta o horário local', () => {
    expect(
      confirmFormSchema.safeParse({ startsAt: '', paymentMethod: '', notes: '' }).success,
    ).toBe(false);
    expect(toLocalStart('05/01/2027', '14:30')).toBe('2027-01-05T14:30');
  });
});

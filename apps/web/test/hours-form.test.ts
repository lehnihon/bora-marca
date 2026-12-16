import { availabilityExceptionInputSchema } from '@bora-marca/contracts';
import { describe, expect, it } from 'vitest';

import {
  blockFormSchema,
  EVERYONE,
  toBlockInput,
  toIntervals,
  toWeekFormValues,
  weekFormSchema,
} from '../screens/business/hours-form';

describe('expediente semanal', () => {
  const intervals = [
    { weekday: 1, start: '08:00', end: '12:00' },
    { weekday: 1, start: '13:00', end: '18:00' },
  ];

  it('ida e volta preserva a pausa', () => {
    expect(toIntervals(toWeekFormValues(intervals))).toEqual(intervals);
  });

  it('dia aberto exige horários coerentes; fechado é ignorado', () => {
    const values = { ...toWeekFormValues([]), d2Open: true, d2Start: '18:00', d2End: '09:00' };
    const result = weekFormSchema.safeParse(values);
    expect(result.error?.issues.map((issue) => issue.path[0])).toEqual(['d2End']);
    expect(weekFormSchema.safeParse({ ...values, d2Open: false }).success).toBe(true);
  });
});

describe('bloqueio', () => {
  const base = {
    staffId: EVERYONE,
    date: '10/01/2030',
    start: '09:00',
    endDate: '',
    end: '18:00',
    reason: '',
  };

  it('sem data de fim vale o mesmo dia', () => {
    const input = toBlockInput(base);
    expect([input.startsAt, input.endsAt, input.staffId]).toEqual([
      '2030-01-10T09:00',
      '2030-01-10T18:00',
      null,
    ]);
    expect(availabilityExceptionInputSchema.safeParse(input).success).toBe(true);
  });

  it('recusa fim antes do início', () => {
    expect(blockFormSchema.safeParse({ ...base, end: '08:00' }).success).toBe(false);
  });
});

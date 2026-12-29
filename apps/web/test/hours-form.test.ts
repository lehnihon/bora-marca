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

  it('um horário vale para todos os dias marcados, com almoço', () => {
    const values = { ...toWeekFormValues([]), start: '09:00', d2Open: false, d3Open: false };
    expect(weekFormSchema.safeParse(values).success).toBe(true);
    const built = toIntervals(values);
    expect(built.map((item) => item.weekday)).toEqual([1, 1, 4, 4, 5, 5]);
    expect(built[0]).toEqual({ weekday: 1, start: '09:00', end: '12:00' });
    expect(toIntervals({ ...values, lunch: false })[0]).toEqual({
      weekday: 1,
      start: '09:00',
      end: '18:00',
    });
  });

  it('dias diferentes abrem o ajuste dia a dia e são preservados', () => {
    const different = [...intervals, { weekday: 6, start: '09:00', end: '13:00' }];
    const values = toWeekFormValues(different);
    expect(values.perDay).toBe(true);
    expect(toIntervals(values)).toEqual(different);
  });

  it('o profissional segue o negócio até escolher horário próprio', () => {
    const follows = toWeekFormValues([], true);
    expect(follows.mode).toBe('business');
    expect(toIntervals(follows)).toEqual([]);
    const none = Object.fromEntries(
      [0, 1, 2, 3, 4, 5, 6].map((day) => [`d${String(day)}Open`, false]),
    );
    const own = weekFormSchema.safeParse({ ...follows, ...none, mode: 'own' });
    expect(own.error?.issues.map((issue) => issue.path[0])).toEqual(['mode']);
  });

  it('dia aberto exige horários coerentes; fechado é ignorado', () => {
    const values = {
      ...toWeekFormValues([]),
      perDay: true,
      d2Open: true,
      d2Start: '18:00',
      d2End: '09:00',
    };
    const closed = Object.fromEntries(
      [0, 1, 3, 4, 5, 6].map((day) => [`d${String(day)}Open`, false]),
    );
    Object.assign(values, closed);
    const result = weekFormSchema.safeParse(values);
    expect(result.error?.issues.map((issue) => issue.path[0])).toEqual(['d2End']);
    expect(weekFormSchema.safeParse({ ...values, d2Open: false }).success).toBe(true);
  });
});

describe('bloqueio', () => {
  const base = {
    kind: 'closed' as const,
    allDay: false,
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

  it('dia inteiro vai até a meia-noite seguinte', () => {
    const input = toBlockInput({ ...base, allDay: true, start: '', end: '' });
    expect([input.startsAt, input.endsAt]).toEqual(['2030-01-10T00:00', '2030-01-11T00:00']);
  });

  it('recusa fim antes do início', () => {
    expect(blockFormSchema.safeParse({ ...base, end: '08:00' }).success).toBe(false);
  });
});

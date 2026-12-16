import { describe, expect, it } from 'vitest';

import { openSlots } from './slots.js';

const rule = {
  weekday: 1,
  startLocalTime: '09:00',
  endLocalTime: '11:00',
  validFrom: null,
  validUntil: null,
};
const base = {
  date: '2027-01-18',
  timezone: 'America/Sao_Paulo',
  rules: [rule],
  extra: [] as { start: Date; end: Date }[],
  blocked: [] as { start: Date; end: Date }[],
  durationMinutes: 60,
  now: new Date('2027-01-01T00:00:00Z'),
};
const times = (input: Partial<typeof base>) =>
  openSlots({ ...base, ...input }).map((slot) => slot.toISOString().slice(11, 16));

describe('horários livres', () => {
  it('cabe a duração inteira dentro do expediente', () => {
    expect(times({})).toEqual(['12:00', '12:30', '13:00']);
  });

  it('adjacente não conflita e o passado não é oferecido', () => {
    const blocked = [
      { start: new Date('2027-01-18T12:00:00Z'), end: new Date('2027-01-18T13:00:00Z') },
    ];
    expect(times({ blocked })).toEqual(['13:00']);
    expect(times({ now: new Date('2027-01-18T12:00:00Z') })).toEqual(['12:30', '13:00']);
  });

  it('respeita o horário de verão do fuso', () => {
    const london = { ...rule, weekday: 0, startLocalTime: '00:00', endLocalTime: '04:00' };
    const slots = openSlots({
      ...base,
      date: '2027-03-28',
      timezone: 'Europe/London',
      rules: [london],
    });
    // O relógio pula uma hora: a janela civil de 4h tem 3h reais.
    expect(slots.at(-1)?.toISOString()).toBe('2027-03-28T02:00:00.000Z');
  });
});

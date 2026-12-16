import { describe, expect, it } from 'vitest';

import { toLocalDateTime, zonedToUtc } from './zoned-time.js';

const utc = (local: string, zone: string) => zonedToUtc(local, zone).toISOString();

describe('horário civil e UTC', () => {
  it('converte no fuso do negócio', () => {
    expect(utc('2026-12-20T09:00', 'America/Sao_Paulo')).toBe('2026-12-20T12:00:00.000Z');
    expect(toLocalDateTime(new Date('2026-12-20T12:00:00Z'), 'America/Sao_Paulo')).toBe(
      '2026-12-20T09:00',
    );
  });

  it('atravessa o horário de verão sem offset fixo', () => {
    // Nova York em 2026: avança em 8 de março e volta em 1º de novembro.
    expect(utc('2026-03-07T09:00', 'America/New_York')).toBe('2026-03-07T14:00:00.000Z');
    expect(utc('2026-03-09T09:00', 'America/New_York')).toBe('2026-03-09T13:00:00.000Z');
    expect(utc('2026-03-08T02:30', 'America/New_York')).toBe('2026-03-08T07:30:00.000Z');
    expect(utc('2026-11-01T01:30', 'America/New_York')).toBe('2026-11-01T05:30:00.000Z');
  });
});

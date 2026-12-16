import { describe, expect, it } from 'vitest';

import { outOfQuietHours } from './quiet-hours.js';

const zone = 'America/Sao_Paulo';
const defer = (at: string) => outOfQuietHours(new Date(at), zone, '20:00', '08:00').toISOString();

describe('horário silencioso', () => {
  it('não mexe fora do intervalo', () => {
    expect(defer('2026-12-16T15:00:00Z')).toBe('2026-12-16T15:00:00.000Z');
    expect(defer('2026-12-16T11:00:00Z')).toBe('2026-12-16T11:00:00.000Z');
  });

  it('adia para as 8h, no mesmo dia ou no seguinte', () => {
    // 21h de 16/12 local → 8h de 17/12.
    expect(defer('2026-12-17T00:00:00Z')).toBe('2026-12-17T11:00:00.000Z');
    // 7h local → 8h do mesmo dia.
    expect(defer('2026-12-16T10:00:00Z')).toBe('2026-12-16T11:00:00.000Z');
  });
});

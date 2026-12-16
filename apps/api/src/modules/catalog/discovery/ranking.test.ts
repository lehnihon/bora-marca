import { describe, expect, it } from 'vitest';

import type { LocatedPoint } from '../../businesses/location/distance.js';
import { decodeRankCursor, encodeRankCursor } from './rank-cursor.js';
import { byRank, NEUTRAL, organicScore, proximityScore } from './ranking.js';

const at = (latitude: number, precision: LocatedPoint['precision'] = 'neighborhood') => ({
  point: { latitude, longitude: -46.53 },
  precision,
});

describe('proximidade (ADR 0016)', () => {
  it('centroide de bairro conta: mesmo ponto vale 1 e 20 km ou mais vale 0', () => {
    expect(proximityScore(at(-22.59), [at(-22.59)])).toBe(1);
    expect(proximityScore(at(-22.59), [at(-22.9)])).toBe(0);
    expect(proximityScore(at(-22.59), [at(-22.64)])).toBeGreaterThan(
      proximityScore(at(-22.59), [at(-22.69)]),
    );
    expect(proximityScore(at(-22.59), [at(-22.9), at(-22.59)])).toBe(1);
  });

  it('é neutra sem dado ou com precisão de cidade', () => {
    expect(proximityScore(null, [at(-22.59)])).toBe(NEUTRAL);
    expect(proximityScore(at(-22.59), [])).toBe(NEUTRAL);
    expect(proximityScore(at(-22.59), [at(-22.59, 'city')])).toBe(NEUTRAL);
    expect(proximityScore(at(-22.59, 'city'), [at(-22.59)])).toBe(NEUTRAL);
  });
});

describe('score e ordem', () => {
  it('soma os pesos com neutro nos critérios sem dado', () => {
    expect(organicScore({ match: 1, proximity: 1, completeness: 1 })).toBe(80);
    expect(organicScore({ match: 1, proximity: NEUTRAL, completeness: 0 })).toBe(62.5);
  });

  it('desempata por id e o cursor é reversível', () => {
    const a = { id: '00000000-0000-4000-8000-000000000001', score: 70 };
    const b = { id: '00000000-0000-4000-8000-000000000002', score: 70 };
    expect([b, a].sort(byRank)).toEqual([a, b]);
    expect(decodeRankCursor(encodeRankCursor(a))).toEqual(a);
    expect(decodeRankCursor('abc')).toBeNull();
  });
});

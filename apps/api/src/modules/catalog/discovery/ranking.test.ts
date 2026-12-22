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

  it('desempata por selo, proximidade, avaliações, atualização e id; o cursor é reversível', () => {
    const base = { score: 70, featured: false, proximity: 0.5, reviewCount: 0, updatedAt: 1000 };
    const a = { ...base, id: '00000000-0000-4000-8000-000000000001' };
    const b = { ...base, id: '00000000-0000-4000-8000-000000000002' };
    expect([b, a].sort(byRank)).toEqual([a, b]);
    for (const better of [
      { featured: true },
      { proximity: 0.9 },
      { reviewCount: 3 },
      { updatedAt: 2000 },
    ]) {
      expect([a, { ...b, ...better }].sort(byRank)[0]?.id).toBe(b.id);
    }
    // O desempate nunca passa na frente de um score maior.
    expect(
      [
        { ...b, featured: true },
        { ...a, score: 71 },
      ].sort(byRank)[0]?.id,
    ).toBe(a.id);
    expect(decodeRankCursor(encodeRankCursor(a))).toEqual(a);
    expect(decodeRankCursor('abc')).toBeNull();
  });
});

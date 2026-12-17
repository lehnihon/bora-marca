import { describe, expect, it } from 'vitest';

import { MAX_ACCURACY_M, nearestNeighborhood } from './nearest-neighborhood.js';

const centro = { item: 'centro', point: { latitude: -22.59, longitude: -46.53 } };
const rural = { item: 'rural', point: { latitude: -22.66, longitude: -46.53 } };
const at = (latitude: number, longitude: number, accuracyM = 30) => ({
  latitude,
  longitude,
  accuracyM,
});

describe('nearestNeighborhood', () => {
  it('escolhe o centroide mais próximo', () => {
    expect(nearestNeighborhood(at(-22.592, -46.531), [rural, centro])).toBe('centro');
    expect(nearestNeighborhood(at(-22.65, -46.53), [centro, rural])).toBe('rural');
  });

  it('não escolhe bairro com posição imprecisa', () => {
    expect(nearestNeighborhood(at(-22.59, -46.53, MAX_ACCURACY_M + 1), [centro])).toBeNull();
    expect(nearestNeighborhood(at(-22.59, -46.53, MAX_ACCURACY_M), [centro])).toBe('centro');
  });

  it('não escolhe bairro quando a posição está longe da cidade', () => {
    expect(nearestNeighborhood(at(-23.55, -46.63), [centro, rural])).toBeNull();
  });

  it('sem bairros devolve nada', () => {
    expect(nearestNeighborhood(at(-22.59, -46.53), [])).toBeNull();
  });
});

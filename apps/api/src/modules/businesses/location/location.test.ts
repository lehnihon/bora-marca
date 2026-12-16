import { describe, expect, it } from 'vitest';

import { evaluateCoverage, type ServiceArea } from './coverage.js';
import { distanceBucket, type LocatedPoint } from './distance.js';
import { boundingBox, haversineDistanceM, isValidPoint } from './geo.js';
import { slugify } from './slugify.js';

const origin = { latitude: -22.59, longitude: -46.53 };
const exact = (latitude: number, longitude: number): LocatedPoint => ({
  point: { latitude, longitude },
  precision: 'exact',
});
/** ~111 m por 0,001° de latitude. */
const north = (meters: number) => exact(origin.latitude + meters / 111_195, origin.longitude);

describe('haversine e bounding box', () => {
  it('mede um grau de latitude e é simétrica', () => {
    const other = { latitude: origin.latitude + 1, longitude: origin.longitude };
    expect(haversineDistanceM(origin, other)).toBeCloseTo(111_195, -1);
    expect(haversineDistanceM(other, origin)).toBe(haversineDistanceM(origin, other));
    expect(haversineDistanceM(origin, origin)).toBe(0);
  });

  it('contém todos os pontos da borda do círculo', () => {
    const box = boundingBox(origin, 10_000);
    for (const [latitude, longitude] of [
      [box.minLatitude, origin.longitude],
      [box.maxLatitude, origin.longitude],
      [origin.latitude, box.minLongitude],
      [origin.latitude, box.maxLongitude],
    ] as const) {
      expect(haversineDistanceM(origin, { latitude, longitude })).toBeGreaterThanOrEqual(9_999);
    }
  });

  it('usa todas as longitudes quando o intervalo daria a volta', () => {
    const box = boundingBox({ latitude: 0, longitude: 179.99 }, 10_000);
    expect([box.minLongitude, box.maxLongitude]).toEqual([-180, 180]);
    expect(boundingBox({ latitude: 89.99, longitude: 0 }, 10_000).maxLatitude).toBe(90);
  });

  it('recusa coordenadas fora das faixas', () => {
    expect(isValidPoint({ latitude: 91, longitude: 0 })).toBe(false);
    expect(isValidPoint({ latitude: 0, longitude: -181 })).toBe(false);
    expect(isValidPoint({ latitude: Number.NaN, longitude: 0 })).toBe(false);
  });
});

describe('faixa de distância', () => {
  const from = exact(origin.latitude, origin.longitude);

  it.each([
    [500, 'under_1km'],
    [1_500, '1_to_2km'],
    [3_000, '2_to_5km'],
    [7_000, '5_to_10km'],
    [15_000, '10_to_20km'],
    [30_000, 'over_20km'],
  ])('%i m → %s', (meters, bucket) => {
    expect(distanceBucket(from, north(meters))).toBe(bucket);
  });

  it('não inventa distância sem dado ou com precisão de cidade', () => {
    expect(distanceBucket(null, from)).toBeNull();
    expect(distanceBucket(from, null)).toBeNull();
    expect(distanceBucket(from, { ...from, precision: 'city' })).toBeNull();
    expect(distanceBucket(from, { ...north(3_000), precision: 'neighborhood' })).toBe('2_to_5km');
  });
});

describe('cobertura', () => {
  const radius: ServiceArea = { kind: 'radius', center: origin, radiusM: 5_000 };
  const municipality: ServiceArea = { kind: 'municipality', cityId: 'socorro' };
  const at = (location: LocatedPoint | null, cityId = 'socorro') => ({ cityId, location });

  it('cobre por raio ou município', () => {
    expect(evaluateCoverage([radius], at(north(4_000)))).toBe('covered');
    expect(evaluateCoverage([radius], at(north(6_000)))).toBe('not_covered');
    expect(evaluateCoverage([municipality], at(null))).toBe('covered');
    expect(evaluateCoverage([municipality], at(null, 'outra'))).toBe('not_covered');
    expect(evaluateCoverage([], at(north(10)))).toBe('not_covered');
  });

  it('fica incerta quando o raio não pode ser conferido', () => {
    expect(evaluateCoverage([radius], at(null))).toBe('uncertain');
    expect(evaluateCoverage([radius], at({ ...north(10), precision: 'city' }))).toBe('uncertain');
    expect(evaluateCoverage([radius, municipality], at(null))).toBe('covered');
  });
});

describe('slugify', () => {
  it('normaliza acentos, pontuação e espaços', () => {
    expect(slugify('  Jardim São José (Zona Rural) ')).toBe('jardim-sao-jose-zona-rural');
  });
});

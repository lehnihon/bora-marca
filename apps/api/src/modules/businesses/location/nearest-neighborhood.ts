import { type GeoPoint, haversineDistanceM } from './geo.js';

/** Acima disso o GPS não distingue bairros vizinhos; a pessoa escolhe o bairro à mão. */
export const MAX_ACCURACY_M = 2_000;
/** Posição mais longe que isso de qualquer bairro não pertence à cidade buscada. */
export const MAX_DISTANCE_M = 15_000;

export interface NeighborhoodCentroid<T> {
  readonly item: T;
  readonly point: GeoPoint;
}

/**
 * Bairro de centroide mais próximo da posição, ou `null`. Imprecisão ou distância além dos limites nunca viram um
 * bairro inventado.
 */
export function nearestNeighborhood<T>(
  position: GeoPoint & { readonly accuracyM: number },
  candidates: readonly NeighborhoodCentroid<T>[],
): T | null {
  if (position.accuracyM > MAX_ACCURACY_M) return null;
  let best: { item: T; meters: number } | null = null;
  for (const candidate of candidates) {
    const meters = haversineDistanceM(position, candidate.point);
    if (!best || meters < best.meters) best = { item: candidate.item, meters };
  }
  return best && best.meters <= MAX_DISTANCE_M ? best.item : null;
}

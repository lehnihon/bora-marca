/**
 * Score orgânico 0–100 (BR-RANKING-001): correspondência 30, proximidade 25, disponibilidade 15, avaliações 15,
 * confiabilidade 10 e completude 5. Sem dado, o critério vale o neutro. O peso de plano entra na TASK-024.
 */
import type { LocatedPoint } from '../../businesses/location/distance.js';
import { haversineDistanceM } from '../../businesses/location/geo.js';

export const NEUTRAL = 0.5;
const PROXIMITY_RANGE_M = 20_000;

/** ADR 0016: centroide de bairro conta; só ausência de dado ou precisão de cidade ficam neutros. */
export function proximityScore(
  origin: LocatedPoint | null,
  targets: readonly LocatedPoint[],
): number {
  if (!origin || origin.precision === 'city') return NEUTRAL;
  const distances = targets
    .filter((target) => target.precision !== 'city')
    .map((target) => haversineDistanceM(origin.point, target.point));
  if (distances.length === 0) return NEUTRAL;
  return Math.max(0, 1 - Math.min(...distances) / PROXIMITY_RANGE_M);
}

export interface RankingSignals {
  readonly match: number;
  readonly proximity: number;
  readonly completeness: number;
}

export function organicScore({ match, proximity, completeness }: RankingSignals): number {
  // Disponibilidade, avaliações e confiabilidade ainda não têm dado: entram neutras.
  const score =
    30 * match + 25 * proximity + 15 * NEUTRAL + 15 * NEUTRAL + 10 * NEUTRAL + 5 * completeness;
  return Math.round(score * 1e6) / 1e6;
}

export interface Ranked {
  readonly id: string;
  readonly score: number;
}

/** Ordem estável: maior score primeiro, id como desempate. */
export const byRank = (a: Ranked, b: Ranked): number =>
  b.score - a.score || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

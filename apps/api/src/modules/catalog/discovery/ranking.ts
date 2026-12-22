/**
 * Score orgânico 0–100 (BR-RANKING-001): correspondência 30, proximidade 25, disponibilidade 15, avaliações 15,
 * confiabilidade 10 e completude 5. Sem dado, o critério vale o neutro. O peso de plano multiplica depois.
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

const PRIOR_RATING = 3;
const PRIOR_WEIGHT = 5;

/** Média bayesiana (FR-SEARCH-004): sem avaliação vale o neutro e poucas notas pesam pouco. */
export function reputationScore(summary: { average: number; count: number } | undefined): number {
  if (!summary) return NEUTRAL;
  const { average, count } = summary;
  const rating = (PRIOR_RATING * PRIOR_WEIGHT + average * count) / (PRIOR_WEIGHT + count);
  return (rating - 1) / 4;
}

export interface RankingSignals {
  readonly match: number;
  readonly proximity: number;
  readonly completeness: number;
  readonly reputation?: number;
}

export function organicScore({
  match,
  proximity,
  completeness,
  reputation = NEUTRAL,
}: RankingSignals): number {
  // Disponibilidade e confiabilidade ainda não têm dado: entram neutras.
  const score =
    30 * match + 25 * proximity + 15 * NEUTRAL + 15 * reputation + 10 * NEUTRAL + 5 * completeness;
  return Math.round(score * 1e6) / 1e6;
}

export interface Ranked {
  readonly id: string;
  readonly score: number;
  /** Selo da comunidade: só desempata, nunca soma ao score (FR-GAMIFICATION-005). */
  readonly featured: boolean;
  readonly proximity: number;
  readonly reviewCount: number;
  /** Última atualização do perfil, em milissegundos. */
  readonly updatedAt: number;
}

/** Ordem estável (ADR 0009): score; no empate, selo, proximidade, volume de avaliações, atualização e id. */
export const byRank = (a: Ranked, b: Ranked): number =>
  b.score - a.score ||
  Number(b.featured) - Number(a.featured) ||
  b.proximity - a.proximity ||
  b.reviewCount - a.reviewCount ||
  b.updatedAt - a.updatedAt ||
  (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

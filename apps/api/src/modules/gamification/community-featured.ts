/** Critérios do selo `community_featured` (PRD: gamificação). Código versionado, sem peso oculto no ranking. */
export const FEATURED = {
  minimumLevelOrder: 3,
  windowDays: 90,
  minimumCompleted: 5,
  minimumReviews: 5,
  minimumAverage: 4.5,
} as const;

export interface FeaturedFacts {
  /** `sort_order` do nível do dono (1 a 4). */
  readonly levelOrder: number;
  /** Contratações concluídas e sem contestação nos últimos 90 dias. */
  readonly completedInWindow: number;
  readonly reviewCount: number;
  readonly reviewAverage: number | null;
  /** Negócio suspenso ou fora de moderação aprovada. */
  readonly sanctioned: boolean;
}

/** O selo vale enquanto os critérios valem: ao deixar de cumpri-los ele some, sem estado guardado. */
export function isCommunityFeatured(facts: FeaturedFacts): boolean {
  return (
    !facts.sanctioned &&
    facts.levelOrder >= FEATURED.minimumLevelOrder &&
    facts.completedInWindow >= FEATURED.minimumCompleted &&
    facts.reviewCount >= FEATURED.minimumReviews &&
    facts.reviewAverage !== null &&
    facts.reviewAverage >= FEATURED.minimumAverage
  );
}

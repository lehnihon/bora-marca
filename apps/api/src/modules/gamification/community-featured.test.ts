import { describe, expect, it } from 'vitest';

import { type FeaturedFacts, isCommunityFeatured } from './community-featured.js';

const ok: FeaturedFacts = {
  levelOrder: 3,
  completedInWindow: 5,
  reviewCount: 5,
  reviewAverage: 4.5,
  sanctioned: false,
};

describe('selo community_featured', () => {
  it('vale no limite exato dos critérios', () => {
    expect(isCommunityFeatured(ok)).toBe(true);
    expect(isCommunityFeatured({ ...ok, levelOrder: 4 })).toBe(true);
  });

  it.each([
    ['nível 2', { levelOrder: 2 }],
    ['4 contratações em 90 dias', { completedInWindow: 4 }],
    ['4 avaliações', { reviewCount: 4 }],
    ['média 4,49', { reviewAverage: 4.49 }],
    ['sem média', { reviewAverage: null }],
    ['sanção ativa', { sanctioned: true }],
  ])('não vale com %s', (_name, patch) => {
    expect(isCommunityFeatured({ ...ok, ...patch })).toBe(false);
  });
});

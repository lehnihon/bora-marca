import { publicReviewSchema } from '@bora-marca/contracts';

import { api } from './client';

/** Uma página de avaliações, da mais recente para a mais antiga. */
export const loadReviewPage = (slug: string, limit: number, cursor?: string) =>
  api.requestPage(
    `/profiles/${encodeURIComponent(slug)}/reviews?limit=${String(limit)}${
      cursor ? `&cursor=${cursor}` : ''
    }`,
    publicReviewSchema,
  );

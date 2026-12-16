import 'server-only';

import { publicReviewsSchema } from '@bora-marca/contracts';

import { guarded } from './business';
import { serverClient } from './server';

export const loadProfileReviews = (slug: string) =>
  guarded(async () => {
    const api = await serverClient();
    const path = `/profiles/${encodeURIComponent(slug)}/reviews`;
    return { reviews: await api.request(path, publicReviewsSchema) };
  });

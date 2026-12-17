import 'server-only';

import { pointsSummarySchema } from '@bora-marca/contracts';

import { guarded } from './business';
import { serverClient } from './server';

export const loadPoints = () =>
  guarded(async () => {
    const api = await serverClient();
    return { summary: await api.request('/me/points', pointsSummarySchema) };
  });

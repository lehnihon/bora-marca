import 'server-only';

import { myPlanSchema } from '@bora-marca/contracts';

import { guarded } from './business';
import { serverClient } from './server';

export const loadMyPlan = () =>
  guarded(async () => {
    const api = await serverClient();
    return { plan: await api.request('/me/plan', myPlanSchema) };
  });

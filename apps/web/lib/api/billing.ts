import 'server-only';

import { planOfferSchema } from '@bora-marca/contracts';
import { z } from 'zod';

import { guarded } from './business';
import { serverClient } from './server';

export const loadPlanOffers = () =>
  guarded(async () => {
    const api = await serverClient();
    return { offers: await api.request('/billing/plans', z.array(planOfferSchema)) };
  });

import 'server-only';

import { creditBalanceSchema } from '@bora-marca/contracts';

import { guarded } from './business';
import { serverClient } from './server';

export const loadMyCredits = () =>
  guarded(async () => {
    const api = await serverClient();
    return { credits: await api.request('/me/credits', creditBalanceSchema) };
  });

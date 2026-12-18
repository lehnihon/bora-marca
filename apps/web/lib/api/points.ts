import 'server-only';

import { pointsSummarySchema, providerUnlocksSchema } from '@bora-marca/contracts';

import { guarded, loadManagedBusinesses } from './business';
import { serverClient } from './server';

export const loadPoints = () =>
  guarded(async () => {
    const api = await serverClient();
    const summary = await api.request('/me/points', pointsSummarySchema);
    const unlocks = await api.request('/me/points/unlocks', providerUnlocksSchema);
    const businesses = (await loadManagedBusinesses()) ?? [];
    return { summary, unlocks, businesses };
  });

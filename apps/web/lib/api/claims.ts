import 'server-only';

import { type Claim, claimSchema } from '@bora-marca/contracts';
import { z } from 'zod';

import { guarded } from './business';
import { serverClient } from './server';

export function loadClaim(claimId: string) {
  return guarded(async (): Promise<{ claim: Claim }> => {
    const api = await serverClient();
    return { claim: await api.request(`/claims/${encodeURIComponent(claimId)}`, claimSchema) };
  });
}

export function loadMyClaims() {
  return guarded(async (): Promise<{ claims: Claim[] }> => {
    const api = await serverClient();
    return { claims: await api.request('/me/claims', z.array(claimSchema)) };
  });
}

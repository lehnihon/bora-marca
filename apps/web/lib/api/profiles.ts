import 'server-only';

import { type UnclaimedProfile, unclaimedProfileSchema } from '@bora-marca/contracts';

import { ApiRequestError } from './errors';
import { serverClient } from './server';

export type ProfileData =
  | { readonly status: 'unavailable' | 'not_found' }
  | { readonly status: 'ok'; readonly profile: UnclaimedProfile };

export async function loadUnclaimedProfile(slug: string): Promise<ProfileData> {
  try {
    const api = await serverClient();
    const profile = await api.request(
      `/profiles/${encodeURIComponent(slug)}`,
      unclaimedProfileSchema,
    );
    return { status: 'ok', profile };
  } catch (error) {
    const missing =
      error instanceof ApiRequestError &&
      (error.code === 'not_found' || error.code === 'validation_failed');
    return { status: missing ? 'not_found' : 'unavailable' };
  }
}

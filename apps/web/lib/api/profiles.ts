import 'server-only';

import {
  businessProfileSchema,
  type UnclaimedProfile,
  unclaimedProfileSchema,
} from '@bora-marca/contracts';

import { guarded } from './business';
import { ApiRequestError } from './errors';
import { originQuery } from '../viewer-origin';
import { serverClient } from './server';
import { loadViewerOrigin } from './viewer-origin';

type ProfileData =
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

/** Visitante usa a projeção pública, que só existe com plano profissional vigente. */
export const loadBusinessProfile = (slug: string, visitor: boolean) =>
  guarded(async () => {
    const api = await serverClient();
    const view = visitor ? 'public' : `details${originQuery(await loadViewerOrigin())}`;
    const path = `/profiles/${encodeURIComponent(slug)}/${view}`;
    return { profile: await api.request(path, businessProfileSchema) };
  });

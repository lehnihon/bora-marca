import 'server-only';

import { cookies } from 'next/headers';

import { ORIGIN_COOKIE, originSlug } from '../viewer-origin';

export async function loadViewerOrigin(): Promise<string | undefined> {
  return originSlug((await cookies()).get(ORIGIN_COOKIE)?.value);
}

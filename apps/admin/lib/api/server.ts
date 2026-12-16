import 'server-only';

import { meResponseSchema, type MeResponse } from '@bora-marca/contracts';
import { cookies } from 'next/headers';

import { resolveServerEnv } from '../server-env';
import { createApiClient, type ApiClient } from './client';
import { ApiRequestError } from './errors';

const { apiInternalUrl } = resolveServerEnv(process.env);

/** Cliente para Server Components: chama a API interna repassando só o cookie da requisição. */
export async function getServerApi(): Promise<ApiClient> {
  const cookieHeader = (await cookies()).toString();
  return createApiClient({
    baseUrl: `${apiInternalUrl}/api/v1`,
    fetcher: (input, init) =>
      fetch(input, {
        ...init,
        credentials: 'omit',
        headers: { ...(init.headers as Record<string, string>), cookie: cookieHeader },
      }),
  });
}

export type SessionState =
  | { readonly status: 'authenticated'; readonly me: MeResponse }
  | { readonly status: 'anonymous' }
  | { readonly status: 'unavailable' };

/** Sessão atual para guards server-side. API fora do ar não vira "deslogado" silencioso. */
export async function getSession(): Promise<SessionState> {
  try {
    const me = await (await getServerApi()).request('/me', meResponseSchema);
    return { status: 'authenticated', me };
  } catch (error) {
    if (error instanceof ApiRequestError && error.code === 'unauthenticated') {
      return { status: 'anonymous' };
    }
    return { status: 'unavailable' };
  }
}

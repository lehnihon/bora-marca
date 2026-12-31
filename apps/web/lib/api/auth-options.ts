import 'server-only';

import { authOptionsSchema } from '@bora-marca/contracts';

import { serverClient } from './server';

/** Sem resposta da API, a tela segue só com e-mail e senha. */
export async function hasGoogleSignIn(): Promise<boolean> {
  try {
    const api = await serverClient();
    return (await api.request('/auth-options', authOptionsSchema)).google;
  } catch {
    return false;
  }
}

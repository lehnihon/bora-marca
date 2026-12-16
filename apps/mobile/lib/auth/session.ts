import { router } from 'expo-router';

import { routes } from '../navigation';
import { authClient } from './client';

/**
 * Encerra a sessão neste aparelho. O `@better-auth/expo` limpa cookie e cache do SecureStore antes
 * de enviar o `sign-out` (mesmo sem rede); a resposta do servidor só revoga a sessão lá também.
 */
export async function endLocalSession(): Promise<void> {
  try {
    await authClient.signOut();
  } catch {
    // Sem rede: a sessão local já foi apagada; a do servidor expira pelo prazo normal.
  }
}

let handling = false;

/** `401` da API: sessão expirada/revogada. Limpa a sessão local e volta ao login (idempotente). */
export async function handleUnauthenticated(): Promise<void> {
  if (handling) return;
  handling = true;
  try {
    await endLocalSession();
    router.replace({ pathname: routes.signIn, params: { expired: '1' } });
  } finally {
    handling = false;
  }
}

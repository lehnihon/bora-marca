import * as Linking from 'expo-linking';

import { routes } from '../navigation';

/**
 * URL de retorno da confirmação de e-mail. Sempre montada pelo app a partir de rota fixa, nunca
 * de entrada externa. Em build de desenvolvimento/produção vira `boramarca://sign-in?verified=1`,
 * cujo scheme consta em `TRUSTED_ORIGINS` da API.
 */
export function verificationCallbackUrl(): string {
  return Linking.createURL(routes.signIn, { queryParams: { verified: '1' } });
}

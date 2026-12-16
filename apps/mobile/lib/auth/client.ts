import { expoClient } from '@better-auth/expo/client';
import { createAuthClient } from 'better-auth/react';
import * as SecureStore from 'expo-secure-store';

import { APP_SCHEME, AUTH_COOKIE_PREFIX, AUTH_STORAGE_PREFIX, apiUrl } from '../env';

/**
 * Better Auth no app (ADR 0004): a sessão fica no SecureStore (Keychain/Keystore), nunca em
 * AsyncStorage, e segue como header `Cookie` + `expo-origin: boramarca://` nas chamadas.
 */
export const authClient = createAuthClient({
  baseURL: `${apiUrl}/api/auth`,
  plugins: [
    expoClient({
      scheme: APP_SCHEME,
      storagePrefix: AUTH_STORAGE_PREFIX,
      cookiePrefix: AUTH_COOKIE_PREFIX,
      storage: SecureStore,
    }),
  ],
});

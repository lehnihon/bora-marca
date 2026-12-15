import { expoClient } from '@better-auth/expo/client';
import * as SecureStore from 'expo-secure-store';

import '../lib/auth/client';
import { APP_SCHEME, AUTH_COOKIE_PREFIX, AUTH_STORAGE_PREFIX } from '../lib/env';

jest.mock('@better-auth/expo/client', () => ({ expoClient: jest.fn(() => ({ id: 'expo' })) }));
jest.mock('better-auth/react', () => ({ createAuthClient: jest.fn(() => ({})) }));

describe('cliente Better Auth do app', () => {
  it('guarda a sessão no SecureStore com o prefixo de cookie da API', () => {
    // Regressão do smoke Android: sem `cookiePrefix`, o expoClient usa `better-auth` e descarta o
    // `Set-Cookie: bora_marca.session_token` logo após o login.
    expect(jest.mocked(expoClient)).toHaveBeenCalledWith({
      scheme: APP_SCHEME,
      storagePrefix: AUTH_STORAGE_PREFIX,
      cookiePrefix: AUTH_COOKIE_PREFIX,
      storage: SecureStore,
    });
    expect(AUTH_COOKIE_PREFIX).toBe('bora_marca');
  });
});

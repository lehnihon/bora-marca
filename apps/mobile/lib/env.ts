import * as Linking from 'expo-linking';

/**
 * Configuração pública do app (vai no bundle: nada aqui é segredo). `EXPO_PUBLIC_API_URL` aponta
 * para a API; o padrão `http://localhost:3000` só vale em desenvolvimento (simulador iOS alcança o
 * host por localhost; emulador Android usa 10.0.2.2 e precisa da variável).
 */
export const APP_SCHEME = 'boramarca';
/** Scheme do app como origem confiável: este valor precisa constar em `TRUSTED_ORIGINS` da API. */
export const APP_ORIGIN = `${APP_SCHEME}://`;

/**
 * Origem enviada como `expo-origin`, idêntica à do `@better-auth/expo` (`Linking.createURL('')`):
 * `boramarca://` em build instalada; com Metro, `boramarca://<host:porta>` (coberto pelo scheme).
 */
export function nativeOrigin(): string {
  return Linking.createURL('', { scheme: APP_SCHEME });
}
export const AUTH_STORAGE_PREFIX = 'bora_marca';
/**
 * Prefixo dos cookies de sessão definido na API (`advanced.cookiePrefix` do Better Auth). O
 * `expoClient` só guarda `Set-Cookie` com este prefixo; o padrão dele (`better-auth`) descartaria a
 * sessão logo após o login.
 */
export const AUTH_COOKIE_PREFIX = 'bora_marca';

export function resolveApiUrl(raw: string | undefined, isDev: boolean): string {
  const value = raw?.trim() || (isDev ? 'http://localhost:3000' : undefined);
  if (!value) throw new Error('EXPO_PUBLIC_API_URL é obrigatória fora de desenvolvimento.');
  const url = new URL(value);
  if (url.pathname !== '/' || url.search || url.hash) {
    throw new Error('EXPO_PUBLIC_API_URL deve ser só a origem da API, sem caminho.');
  }
  if (!isDev && url.protocol !== 'https:') {
    throw new Error('EXPO_PUBLIC_API_URL precisa ser https fora de desenvolvimento.');
  }
  return url.origin;
}

// Acesso com ponto de propósito: o Expo só embute `process.env.EXPO_PUBLIC_*` nessa forma.
export const apiUrl = resolveApiUrl(process.env.EXPO_PUBLIC_API_URL as string | undefined, __DEV__);

/** Endereço da versão web, para compartilhar links; sem ele o botão de compartilhar não aparece. */
export const webUrl =
  (process.env.EXPO_PUBLIC_WEB_URL as string | undefined)?.trim() ||
  (__DEV__ ? 'http://localhost:3002' : null);

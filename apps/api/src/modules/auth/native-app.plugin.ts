/**
 * O que o app precisa do Better Auth para entrar pelo Google. Equivale ao plugin de servidor do
 * `@better-auth/expo`, que arrastaria o React Native inteiro para a API.
 */
import type { BetterAuthPlugin } from 'better-auth';
import { APIError, createAuthEndpoint, createAuthMiddleware } from 'better-auth/api';
import { z } from 'zod';

/** Só o Google: o redirecionamento não vira um desvio para qualquer endereço. */
const PROVIDER_ORIGIN = 'https://accounts.google.com';

/** O navegador do aparelho passa por aqui para receber o cookie que o retorno vai conferir. */
const authorizationProxy = createAuthEndpoint(
  '/expo-authorization-proxy',
  {
    method: 'GET',
    query: z.object({ authorizationURL: z.url(), oauthState: z.string().optional() }),
    metadata: { isAction: false },
  },
  async (ctx) => {
    const { authorizationURL, oauthState } = ctx.query;
    const url = new URL(authorizationURL);
    const state = url.searchParams.get('state');
    if (url.origin !== PROVIDER_ORIGIN || authorizationURL.includes('#') || !state) {
      throw new APIError('BAD_REQUEST', { message: 'Endereço de autorização inválido.' });
    }
    if (oauthState) {
      const cookie = ctx.context.createAuthCookie('oauth_state', { maxAge: 600 });
      ctx.setCookie(cookie.name, oauthState, cookie.attributes);
    } else {
      const cookie = ctx.context.createAuthCookie('state', { maxAge: 300 });
      await ctx.setSignedCookie(cookie.name, state, ctx.context.secret, cookie.attributes);
    }
    throw ctx.redirect(authorizationURL);
  },
);

export const nativeApp = (): BetterAuthPlugin => ({
  id: 'expo',
  // O app não manda `Origin`; a mesma lista de origens confiáveis confere o que ele declara.
  onRequest(request) {
    const origin = request.headers.get('expo-origin');
    if (!origin || request.headers.get('origin')) return Promise.resolve(undefined);
    const headers = new Headers(request.headers);
    headers.set('origin', origin);
    return Promise.resolve({ request: new Request(request, { headers }) });
  },
  hooks: {
    after: [
      {
        // No retorno para o esquema do app, o cookie de sessão vai no próprio endereço.
        matcher: (context) => Boolean(context.path?.startsWith('/callback')),
        handler: createAuthMiddleware((ctx) => {
          const headers = ctx.context.responseHeaders;
          const location = headers?.get('location');
          const cookie = headers?.get('set-cookie');
          if (!location || !cookie || /^https?:/.test(location)) return Promise.resolve();
          if (!ctx.context.isTrustedOrigin(location)) return Promise.resolve();
          const url = new URL(location);
          url.searchParams.set('cookie', cookie);
          ctx.setHeader('location', url.toString());
          return Promise.resolve();
        }),
      },
    ],
  },
  endpoints: { expoAuthorizationProxy: authorizationProxy },
});

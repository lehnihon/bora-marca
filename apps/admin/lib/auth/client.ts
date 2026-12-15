import { createAuthClient } from 'better-auth/client';

/**
 * Better Auth client do web app. Fala com `/api/auth/*` no mesmo domínio (proxy do Next):
 * a sessão é o cookie HttpOnly emitido pela API; o client nunca lê nem guarda token.
 */
export const authClient = createAuthClient({ basePath: '/api/auth' });

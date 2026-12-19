import { join } from 'node:path';

import type { NextConfig } from 'next';

import { resolveServerEnv } from './lib/server-env';

const { apiInternalUrl } = resolveServerEnv(process.env);

// Cabeçalhos de segurança do app web. A sessão é cookie HttpOnly emitido pela API e
// repassado pelo proxy same-origin abaixo; nenhum token fica em localStorage.
const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self), payment=()' },
];

const config: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  // Só no build do Docker: saída com apenas o que o servidor usa (`docker/*.Dockerfile`).
  ...(process.env.NEXT_OUTPUT === 'standalone'
    ? { output: 'standalone' as const, outputFileTracingRoot: join(process.cwd(), '../..') }
    : {}),
  headers() {
    return Promise.resolve([{ source: '/:path*', headers: securityHeaders }]);
  },
  // Proxy same-origin para a API: cookies de sessão ficam first-party no domínio do web app
  // (SameSite=Lax) e a API valida o Origin do próprio web app (TRUSTED_ORIGINS).
  rewrites() {
    return Promise.resolve([
      { source: '/api/auth/:path*', destination: `${apiInternalUrl}/api/auth/:path*` },
      { source: '/api/v1/:path*', destination: `${apiInternalUrl}/api/v1/:path*` },
    ]);
  },
};

export default config;

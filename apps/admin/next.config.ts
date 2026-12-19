import { join } from 'node:path';

import type { NextConfig } from 'next';

import { resolveServerEnv } from './lib/server-env';

const { apiInternalUrl } = resolveServerEnv(process.env);

// Backoffice: nunca indexado, nunca em iframe, sem cache compartilhado de páginas.
const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'no-referrer' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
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
  // Proxy same-origin para a API (como em apps/web): cookie first-party no domínio do admin;
  // a API valida o Origin do admin pela allowlist e aplica RBAC em toda rota /admin.
  rewrites() {
    return Promise.resolve([
      { source: '/api/auth/:path*', destination: `${apiInternalUrl}/api/auth/:path*` },
      { source: '/api/v1/:path*', destination: `${apiInternalUrl}/api/v1/:path*` },
    ]);
  },
};

export default config;

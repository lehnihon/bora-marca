import { join } from 'node:path';

import type { NextConfig } from 'next';

// Cabeçalhos de segurança do site público. Não há sessão, cookies de auth nem formulários.
const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
];

const config: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  // Só no build do Docker: saída com apenas o que o servidor usa (`docker/*.Dockerfile`).
  ...(process.env.NEXT_OUTPUT === 'standalone'
    ? { output: 'standalone' as const, outputFileTracingRoot: join(process.cwd(), '../..') }
    : {}),
  // Build, cache e deployment próprios: o site não compartilha nada com web/admin.
  headers() {
    return Promise.resolve([{ source: '/:path*', headers: securityHeaders }]);
  },
};

export default config;

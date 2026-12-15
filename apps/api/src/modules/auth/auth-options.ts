import type { BetterAuthOptions } from 'better-auth';

/**
 * Opções do Better Auth que afetam o schema gerado (tabelas, colunas, plugins).
 * São compartilhadas pelo runtime (`auth.factory.ts`) e pelo gerador (`auth.schema-config.ts`), para que
 * `pnpm --filter @bora-marca/api auth:check` detecte qualquer divergência entre o código e o schema versionado.
 * Sem segredos aqui.
 */
export const authSchemaOptions = {
  basePath: '/api/auth',
  emailAndPassword: { enabled: true },
  rateLimit: {
    // Banco como storage: limites valem entre réplicas da API, sem Redis no desenvolvimento local.
    storage: 'database',
  },
  plugins: [],
} satisfies Partial<BetterAuthOptions>;

/** O adapter grava em snake_case, como o resto do schema (DATABASE_SCHEMA §2.1). */
export const drizzleAdapterBaseOptions = {
  provider: 'pg',
  camelCase: false,
  transaction: true,
} as const;

/**
 * Entrada do gerador oficial (`pnpm --filter @bora-marca/api auth:generate`). Não é carregada em runtime.
 * Usa as mesmas opções de schema do runtime e um adapter sem conexão: o gerador só lê a configuração.
 */
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';

import { authSchemaOptions, drizzleAdapterBaseOptions } from './auth-options.js';

export const auth = betterAuth({
  ...authSchemaOptions,
  database: drizzleAdapter({}, drizzleAdapterBaseOptions),
});

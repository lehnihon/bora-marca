import nextPlugin from '@next/eslint-plugin-next';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';

import { base } from '@bora-marca/config/eslint';

// O site público não tem autenticação, banco, contratos autenticados nem formulários (FR-SITE-006).
const forbidden = [
  {
    group: ['better-auth', 'better-auth/*', '@better-auth/*'],
    message: 'O site não tem autenticação.',
  },
  {
    group: ['drizzle-orm', 'drizzle-orm/*', 'pg', 'postgres', 'ioredis', 'bullmq', '@nestjs/*'],
    message: 'Código server-only não entra no site.',
  },
  {
    group: ['@lehnihon/bit-form', '@lehnihon/bit-form/*'],
    message: 'O site estático não tem formulários.',
  },
  { group: ['@bora-marca/api', '@bora-marca/api/*'], message: 'O site não importa a API.' },
];

export default [
  ...base,
  {
    languageOptions: {
      parserOptions: { tsconfigRootDir: import.meta.dirname },
      globals: { ...globals.browser },
    },
  },
  { ignores: ['next-env.d.ts'] },
  {
    plugins: { '@next/next': nextPlugin, 'react-hooks': reactHooks },
    rules: {
      ...nextPlugin.configs.recommended.rules,
      ...nextPlugin.configs['core-web-vitals'].rules,
      ...reactHooks.configs.recommended.rules,
      'no-restricted-imports': ['error', { patterns: forbidden }],
    },
  },
];

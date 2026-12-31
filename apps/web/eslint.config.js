import nextPlugin from '@next/eslint-plugin-next';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';

import { base } from '@bora-marca/config/eslint';

// Formulários: somente Bit Form, máscaras de @lehnihon/bit-form/mask e resolver Zod (ADR 0003).
const otherFormLibraries = {
  group: [
    'react-hook-form',
    '@hookform/*',
    'formik',
    '@tanstack/react-form',
    '@tanstack/form-core',
    'final-form',
    'react-final-form',
    'imask',
    'react-imask',
    'react-input-mask',
    'react-number-format',
    'inputmask',
    'cleave.js',
    'text-mask*',
    'vanilla-masker',
    'maska',
    'react-text-mask',
  ],
  message: 'Use @lehnihon/bit-form (estado, máscaras e resolver Zod) — ADR 0003.',
};
const serverOnly = {
  group: ['drizzle-orm', 'drizzle-orm/*', 'pg', 'postgres', 'ioredis', 'bullmq', '@nestjs/*'],
  message: 'Código server-only não entra no web app.',
};
const betterAuthServerMessage = 'O web app só usa o client do Better Auth (better-auth/client).';
const betterAuthServerPaths = ['better-auth', 'better-auth/api', 'better-auth/plugins'].map(
  (name) => ({ name, message: betterAuthServerMessage }),
);
const betterAuthAdapters = {
  group: ['better-auth/adapters/*', 'better-auth/db', 'better-auth/node'],
  message: betterAuthServerMessage,
};

export default [
  ...base,
  {
    languageOptions: {
      parserOptions: { tsconfigRootDir: import.meta.dirname },
      globals: { ...globals.browser },
    },
  },
  { ignores: ['next-env.d.ts', 'public/maplibre/**', 'scripts/**'] },
  {
    plugins: { '@next/next': nextPlugin, 'react-hooks': reactHooks },
    rules: {
      ...nextPlugin.configs.recommended.rules,
      ...nextPlugin.configs['core-web-vitals'].rules,
      ...reactHooks.configs.recommended.rules,
      'no-restricted-imports': [
        'error',
        {
          paths: betterAuthServerPaths,
          patterns: [otherFormLibraries, serverOnly, betterAuthAdapters],
        },
      ],
    },
  },
  {
    // Telas, componentes e hooks não fazem fetch inline: tudo passa por lib/api (ARCHITECTURE §9.3).
    files: ['screens/**', 'components/**', 'hooks/**', 'app/**'],
    rules: {
      'no-restricted-globals': [
        'error',
        { name: 'fetch', message: 'Use o cliente HTTP único em lib/api/.' },
      ],
    },
  },
];

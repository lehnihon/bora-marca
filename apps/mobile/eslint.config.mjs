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
    'react-native-mask-text',
    'react-native-masked-text',
    'react-native-mask-input',
    'react-native-text-input-mask',
    'imask',
    'react-imask',
    'react-number-format',
    'inputmask',
    'text-mask*',
  ],
  message: 'Use @lehnihon/bit-form (estado, máscaras e resolver Zod) — ADR 0003.',
};
const serverOnly = {
  group: ['drizzle-orm', 'drizzle-orm/*', 'pg', 'postgres', 'ioredis', 'bullmq', '@nestjs/*'],
  message: 'Código server-only não entra no app.',
};
// Sessão só no SecureStore via @better-auth/expo (ADR 0004): nada de AsyncStorage/cookies genéricos.
const insecureStorage = {
  group: ['@react-native-async-storage/*', 'react-native-mmkv', '@react-native-cookies/*'],
  message: 'Sessão e dados sensíveis ficam no expo-secure-store, via @better-auth/expo.',
};
const betterAuthMessage =
  'O app só usa o client do Better Auth (better-auth/react + @better-auth/expo/client).';
const betterAuthServerPaths = [
  'better-auth',
  'better-auth/api',
  'better-auth/plugins',
  '@better-auth/expo',
].map((name) => ({ name, message: betterAuthMessage }));
const betterAuthAdapters = {
  group: ['better-auth/adapters/*', 'better-auth/db', 'better-auth/node'],
  message: betterAuthMessage,
};

export default [
  ...base,
  {
    languageOptions: {
      parserOptions: { tsconfigRootDir: import.meta.dirname },
      globals: { ...globals.browser, __DEV__: 'readonly' },
    },
  },
  {
    ignores: ['dist/**', '.expo/**', 'android/**', 'ios/**', 'babel.config.cjs', 'jest.config.cjs'],
  },
  {
    plugins: { 'react-hooks': reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'no-restricted-imports': [
        'error',
        {
          paths: betterAuthServerPaths,
          patterns: [otherFormLibraries, serverOnly, insecureStorage, betterAuthAdapters],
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

import { base } from '@bora-marca/config/eslint';

/** Camadas da API (ADR 0014). Cada bloco repete a restrição comum porque blocos posteriores substituem a regra. */
const noHttpException = {
  name: '@nestjs/common',
  importNames: ['HttpException'],
  message: 'Lance DomainError (common/errors.ts); só o AllExceptionsFilter conhece HTTP.',
};
const noDrizzle = {
  group: ['drizzle-orm', 'drizzle-orm/*', '**/database/schema/**', '**/database/schema/index.js'],
  message: 'Queries ficam em repositories; services/controllers não montam SQL (ADR 0014).',
};

export default [
  ...base,
  { languageOptions: { parserOptions: { tsconfigRootDir: import.meta.dirname } } },
  {
    // Decorators do NestJS usam classes vazias e parâmetros só para metadados.
    files: ['src/**/*.ts', 'test/**/*.ts', 'test-queue/**/*.ts'],
    rules: {
      '@typescript-eslint/no-extraneous-class': 'off',
      // NestJS e Express tipam objetos de opções como classes (NestApplicationContextOptions, IncomingMessage);
      // a regra acusa o uso documentado dessas APIs com objeto literal.
      '@typescript-eslint/no-unsafe-class-instance-assignment': 'off',
    },
  },
  {
    files: ['src/**/*.ts'],
    ignores: ['src/common/all-exceptions.filter.ts'],
    rules: { 'no-restricted-imports': ['error', { paths: [noHttpException] }] },
  },
  {
    // Repository só persiste: devolve linha ou `undefined`, nunca string de status nem erro de regra.
    files: ['src/**/*.repository.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [noHttpException],
          patterns: [
            {
              group: ['**/common/errors.js', '**/*.errors.js', '**/*.rules.js'],
              message:
                'Repository não aplica regra nem lança erro de domínio; faça isso no service (ADR 0014).',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/**/*.service.ts', 'src/**/*.rules.ts'],
    rules: {
      'no-restricted-imports': ['error', { paths: [noHttpException], patterns: [noDrizzle] }],
    },
  },
  {
    // Controller fino: valida, delega ao service e serializa; não acessa banco nem repositories.
    files: ['src/**/*.controller.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [noHttpException],
          patterns: [
            noDrizzle,
            {
              group: ['**/database/client.js', '**/*.repository.js'],
              message: 'Controller chama o service, nunca banco ou repository (ADR 0014).',
            },
          ],
        },
      ],
    },
  },
];

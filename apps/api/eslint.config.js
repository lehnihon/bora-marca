import { base } from '@bora-marca/config/eslint';

export default [
  ...base,
  { languageOptions: { parserOptions: { tsconfigRootDir: import.meta.dirname } } },
  {
    // Decorators do NestJS usam classes vazias e parâmetros só para metadados.
    files: ['src/**/*.ts', 'test/**/*.ts'],
    rules: {
      '@typescript-eslint/no-extraneous-class': 'off',
      // NestJS e Express tipam objetos de opções como classes (NestApplicationContextOptions, IncomingMessage);
      // a regra acusa o uso documentado dessas APIs com objeto literal.
      '@typescript-eslint/no-unsafe-class-instance-assignment': 'off',
    },
  },
];

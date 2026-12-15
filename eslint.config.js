import { base } from '@bora-marca/config/eslint';

export default [
  ...base,
  { languageOptions: { parserOptions: { tsconfigRootDir: import.meta.dirname } } },
  { ignores: ['.dependency-cruiser.cjs'] },
];

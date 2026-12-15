/** Testes do app com jest-expo (mocks de módulos nativos) e Testing Library. */
const transformed = [
  '.pnpm',
  'react-native',
  '@react-native',
  '@react-native-community',
  'expo',
  '@expo',
  '@expo-google-fonts',
  'react-navigation',
  '@react-navigation',
  // Pacotes ESM usados pelo app além dos do preset.
  '@lehnihon/bit-form',
  'better-auth',
  '@better-auth',
  'better-call',
  'nanostores',
  '@nanostores',
];

module.exports = {
  preset: 'jest-expo',
  testMatch: ['<rootDir>/test/**/*.test.ts?(x)'],
  setupFiles: ['<rootDir>/test/setup.ts'],
  setupFilesAfterEnv: ['<rootDir>/test/setup-after-env.ts'],
  testTimeout: 30000,
  transformIgnorePatterns: [
    `/node_modules/(?!(${transformed.map((name) => name.replace(/[.]/g, '\\.')).join('|')}))`,
    '/node_modules/react-native-reanimated/plugin/',
    '/node_modules/@react-native/babel-preset/',
  ],
};

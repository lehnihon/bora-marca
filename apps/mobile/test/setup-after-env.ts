// Área segura com insets fixos (mock oficial da biblioteca), sem provider nativo.
jest.mock(
  'react-native-safe-area-context',
  () =>
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- fábrica de jest.mock é síncrona
    (require('react-native-safe-area-context/jest/mock') as { default: unknown }).default,
);

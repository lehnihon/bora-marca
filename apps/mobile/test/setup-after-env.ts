// Área segura com insets fixos (mock oficial da biblioteca), sem provider nativo.
jest.mock(
  'react-native-safe-area-context',
  () =>
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- fábrica de jest.mock é síncrona
    (require('react-native-safe-area-context/jest/mock') as { default: unknown }).default,
);

// O sino consulta a sessão (ESM nativo do Better Auth); nas telas ele fica de fora, e tem teste próprio.
jest.mock('../components/AlertBell', () => ({ AlertBell: () => null }));

// Push depende de módulo nativo; o comportamento dele tem teste próprio (`push.test.tsx`).
jest.mock('../lib/push', () => ({
  pushStatus: jest.fn(() => Promise.resolve('off')),
  registerDevice: jest.fn(),
  enablePush: jest.fn(),
  unregisterDevice: jest.fn(),
}));

// O tipo de conta vem da sessão; nas telas vale o de cliente, salvo quando o teste troca.
jest.mock('../hooks/useAccountType', () => ({ useAccountType: jest.fn(() => 'customer') }));

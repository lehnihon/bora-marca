import type * as React from 'react';

import type * as Celebrations from '../lib/celebration';
import type * as Locks from '../lib/navigation-lock';
import type * as Toasts from '../lib/toast';

type ReactModule = typeof React;
type ToastModule = typeof Toasts;
type LockModule = typeof Locks;
type CelebrationModule = typeof Celebrations;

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

// Os avisos rápidos não passam de um teste para o outro. Só quem montou o `Toaster` precisa de `act`.
afterEach(() => {
  const { toast } = jest.requireActual<ToastModule>('../lib/toast');
  if (toast.snapshot().length === 0) return;
  const { act } = jest.requireActual<ReactModule>('react');
  act(() => {
    toast.clear();
  });
});

// Nem a comemoração de um envio passa para o teste seguinte.
beforeEach(() => {
  jest.requireActual<CelebrationModule>('../lib/celebration').celebration.dismiss();
});

// A trava de toque duplo vale para o aparelho, não entre testes.
beforeEach(() => {
  jest.requireActual<LockModule>('../lib/navigation-lock').resetNavigationLock();
});

// O "Voltar" dos títulos usa o roteador (ESM nativo do Expo Router); cada teste pode trocar o mock.
jest.mock('expo-router', () => ({
  useRouter: jest.fn(() => ({
    push: jest.fn(),
    back: jest.fn(),
    replace: jest.fn(),
    dismissTo: jest.fn(),
    canGoBack: () => true,
  })),
  useFocusEffect: jest.fn(),
  useLocalSearchParams: jest.fn(() => ({})),
  Redirect: () => null,
}));

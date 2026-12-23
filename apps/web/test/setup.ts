import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

afterEach(() => {
  cleanup();
});

// O sino consulta a sessão pela rede; nas telas ele fica de fora, e tem teste próprio.
vi.mock('../components/AlertBell', () => ({ AlertBell: () => null }));

import { cleanup } from '@testing-library/react';
import { toast } from '../lib/toast';
import { afterEach, vi } from 'vitest';

afterEach(() => {
  cleanup();
  toast.clear();
});

// O sino consulta a sessão pela rede; nas telas ele fica de fora, e tem teste próprio.
vi.mock('../components/AlertBell', () => ({ AlertBell: () => null }));

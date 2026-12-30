import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { BackButton } from '../components/BackButton';

const router = { back: vi.fn(), push: vi.fn(), replace: vi.fn() };
vi.mock('next/navigation', () => ({ useRouter: () => router }));

afterEach(() => {
  window.history.replaceState(null, '', '/');
  vi.clearAllMocks();
});

describe('voltar', () => {
  it('depois de um envio vai à lista, não ao passo anterior', async () => {
    window.history.pushState(null, '', '/requests/1?created=1');
    render(<BackButton fallback="/requests" />);
    await userEvent.click(screen.getByRole('button', { name: 'Voltar' }));
    expect(router.replace).toHaveBeenCalledWith('/requests');
    expect(router.back).not.toHaveBeenCalled();
  });
});

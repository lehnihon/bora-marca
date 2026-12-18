import { render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { describe, expect, it, vi } from 'vitest';

import { ProviderUnlock } from '../screens/points/ProviderUnlock';

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

const base = { id: '5b9a5d0e-3f0c-4c3f-8d0a-0f6a1d0c9b11', expiresAt: '2030-02-01T12:00:00.000Z' };
const shops = [{ id: '7a1b5d0e-3f0c-4c3f-8d0a-0f6a1d0c9b22', name: 'Elétrica Central' }];

describe('liberação de fornecedor do nível 3', () => {
  it('disponível: escolhe o negócio, ativa e passa no axe', async () => {
    const { container } = render(
      <ProviderUnlock
        unlock={{ ...base, status: 'available', photoBonusEndsAt: null }}
        businesses={shops}
      />,
    );
    expect(screen.getByRole('button', { name: 'Ativar fotos extras' })).toBeTruthy();
    expect(screen.getByLabelText('Negócio')).toBeTruthy();
    expect(document.body.textContent).toContain('Não há antecipação de agenda');
    expect((await axe.run(container)).violations).toEqual([]);
  });

  it('ativada e expirada só informam; sem negócio explica o que falta', () => {
    const { rerender } = render(
      <ProviderUnlock
        unlock={{ ...base, status: 'activated', photoBonusEndsAt: '2030-01-08T12:00:00.000Z' }}
        businesses={shops}
      />,
    );
    expect(screen.getByText('Fotos extras ativas')).toBeTruthy();
    rerender(
      <ProviderUnlock
        unlock={{ ...base, status: 'expired', photoBonusEndsAt: null }}
        businesses={shops}
      />,
    );
    expect(screen.getByText('Liberação expirada')).toBeTruthy();
    rerender(
      <ProviderUnlock
        unlock={{ ...base, status: 'available', photoBonusEndsAt: null }}
        businesses={[]}
      />,
    );
    expect(document.body.textContent).toContain('Cadastre ou reivindique um negócio');
  });
});

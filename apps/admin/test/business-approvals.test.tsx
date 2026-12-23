import type { AdminBusiness } from '@bora-marca/contracts';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { BusinessApprovalsScreen } from '../screens/review/BusinessApprovalsScreen';

const request = vi.fn();
vi.mock('../lib/api/client', () => ({
  api: { request: (...args: unknown[]): unknown => request(...args), requestPage: vi.fn() },
}));

const business: AdminBusiness = {
  id: 'b0e4c7a2-1111-4a11-8a11-0000000000b1',
  name: 'Oficina Nova',
  cityName: 'Socorro',
  neighborhoodName: 'Centro',
  phoneE164: '+5519999990000',
  ownerName: 'Pessoa Profissional',
  ownerEmail: 'pro@exemplo.test',
  categoryNames: ['Elétrica'],
  moderationStatus: 'pending',
  createdAt: '2026-12-23T12:00:00.000Z',
};

beforeEach(() => {
  request.mockReset().mockResolvedValue(business);
});

describe('aprovação de perfis novos', () => {
  it('registra a decisão com motivo e tira o perfil da fila', async () => {
    render(
      <BusinessApprovalsScreen
        initial={{ items: [business], page: { limit: 50, hasMore: false, nextCursor: null } }}
        timeZone="America/Sao_Paulo"
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Analisar' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Aprovar e publicar' }));
    fireEvent.change(screen.getByLabelText('Motivo'), { target: { value: 'Cadastro conferido.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Registrar decisão' }));
    await waitFor(() => {
      expect(screen.getByText('Nada aguardando análise.')).toBeDefined();
    });
    expect(request).toHaveBeenCalledWith(
      `/admin/businesses/${business.id}/decision`,
      expect.anything(),
      { method: 'POST', body: { decision: 'approve', reason: 'Cadastro conferido.' } },
    );
  });
});

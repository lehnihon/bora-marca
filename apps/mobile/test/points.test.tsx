import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { PointsScreen } from '../screens/points/PointsScreen';

const mockRequest = jest.fn();
const mockRequestPage = jest.fn();
jest.mock('../lib/api/client', () => ({
  api: {
    request: (...args: unknown[]): unknown => mockRequest(...args),
    requestPage: (...args: unknown[]): unknown => mockRequestPage(...args),
  },
}));

const ID = 'b0e4c7a2-1111-4a11-8a11-0000000000e1';
const BUSINESS = 'b0e4c7a2-1111-4a11-8a11-0000000000e2';
const summary = {
  points: 320,
  level: { code: 'level_3', name: 'Ouro', order: 3 },
  levels: ['Bronze', 'Prata', 'Ouro', 'Platina', 'Diamante'].map((name, index) => ({
    order: index + 1,
    name,
    minimumPoints: [0, 100, 300, 700, 1500][index] ?? 0,
  })),
  nextLevel: { name: 'Platina', minimumPoints: 700 },
  entries: [{ id: ID, points: 5, rule: 'review_published', createdAt: '2026-12-01T12:00:00.000Z' }],
};
const unlock = (status: string) => ({
  id: ID,
  expiresAt: '2030-01-01T00:00:00.000Z',
  status,
  photoBonusEndsAt: status === 'activated' ? '2030-01-08T12:00:00.000Z' : null,
});

beforeEach(() => {
  mockRequest.mockReset();
  mockRequestPage.mockReset();
  mockRequestPage.mockResolvedValue({ items: [{ id: BUSINESS, name: 'Elétrica Exemplo' }] });
});

describe('pontos no app', () => {
  it('mostra nível e extrato e ativa a liberação de fornecedor', async () => {
    let status = 'available';
    mockRequest.mockImplementation((path: string) => {
      if (path === '/me') return Promise.resolve({ accountType: 'professional' });
      if (path === '/me/points') return Promise.resolve(summary);
      if (path === '/me/points/unlocks') return Promise.resolve([unlock(status)]);
      status = 'activated';
      return Promise.resolve({});
    });
    await render(<PointsScreen />);
    expect(await screen.findByText(/Faltam 380 pontos para Platina/)).toBeOnTheScreen();
    expect(screen.getByText('+5 · Avaliação publicada')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Ativar fotos extras' }));
    await waitFor(() => {
      expect(screen.getByText('Fotos extras ativas')).toBeOnTheScreen();
    });
    expect(mockRequest).toHaveBeenCalledWith(
      `/me/points/unlocks/${ID}/activate`,
      expect.anything(),
      { method: 'POST', body: { businessId: BUSINESS } },
    );
    // O profissional vê as vantagens dele, não só o crédito.
    expect(screen.getAllByText(/listagem/).length).toBeGreaterThan(0);
  });

  it('sem liberação não busca negócios', async () => {
    mockRequest.mockImplementation((path: string) =>
      Promise.resolve(
        path === '/me'
          ? { accountType: 'customer' }
          : path === '/me/points'
            ? { ...summary, entries: [] }
            : [],
      ),
    );
    await render(<PointsScreen />);
    expect(await screen.findByText('Nenhum ponto ainda.')).toBeOnTheScreen();
    expect(mockRequestPage).not.toHaveBeenCalled();
    // Cliente não vê as vantagens de quem atende.
    expect(screen.queryByText(/listagem/)).toBeNull();
  });
});

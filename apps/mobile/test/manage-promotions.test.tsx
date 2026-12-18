import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { ManagePromotionsScreen } from '../screens/promotions/ManagePromotionsScreen';

const mockRequest = jest.fn();
const mockRequestPage = jest.fn();
jest.mock('../lib/api/client', () => ({
  api: {
    request: (...args: unknown[]): unknown => mockRequest(...args),
    requestPage: (...args: unknown[]): unknown => mockRequestPage(...args),
  },
}));

const ID = 'b0e4c7a2-1111-4a11-8a11-0000000000d1';
const promotion = {
  id: ID,
  title: 'Tomadas em dobro',
  description: 'Na troca de tomadas, a segunda sai pela metade.',
  offerTerms: null,
  status: 'active',
  canResume: false,
  categoryName: 'Elétrica',
  endsAt: '2030-01-20T12:00:00.000Z',
  removalReason: null,
};
const page = (items: unknown[]) =>
  Promise.resolve({ items, page: { limit: 50, hasMore: false, nextCursor: null } });

beforeEach(() => {
  mockRequest.mockReset();
  mockRequestPage.mockReset();
  mockRequest.mockImplementation((path: string) => {
    if (path.endsWith('/promotions')) return Promise.resolve([promotion]);
    if (path === '/me/credits') {
      return Promise.resolve({ balance: 2, limit: 5, nextRechargeAt: null });
    }
    return Promise.resolve(promotion);
  });
  mockRequestPage.mockImplementation(() => page([]));
});

describe('gestão de promoções no app', () => {
  it('lista as promoções e avisa que pausar ou encerrar não devolve o crédito', async () => {
    await render(<ManagePromotionsScreen businessId="b1" />);
    expect(await screen.findByText('Tomadas em dobro')).toBeOnTheScreen();
    expect(
      screen.getByText(/Pausar, encerrar ou deixar vencer não devolve o crédito/),
    ).toBeOnTheScreen();
    expect(await screen.findByText(/usa 1 crédito/)).toBeOnTheScreen();
  });

  it('pausa pela API com a ação certa', async () => {
    await render(<ManagePromotionsScreen businessId="b1" />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Pausar' }));
    await waitFor(() => {
      expect(mockRequest).toHaveBeenCalledWith(
        `/businesses/b1/promotions/${ID}/transitions`,
        expect.anything(),
        { method: 'POST', body: { action: 'pause' } },
      );
    });
  });
});

import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { ManagePromotionsScreen } from '../screens/promotions/ManagePromotionsScreen';
import { PromotionFormScreen } from '../screens/promotions/PromotionFormScreen';

const mockRequest = jest.fn();
const mockRequestPage = jest.fn();
const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush }),
  useFocusEffect: jest.fn(),
}));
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
  it('lista as promoções e abre a publicação pelo botão de adicionar', async () => {
    await render(<ManagePromotionsScreen businessId="b1" />);
    expect(await screen.findByText('Tomadas em dobro')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Publicar promoção' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Nova promoção' }));
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/promotion-new/[businessId]',
      params: { businessId: 'b1' },
    });
  });

  it('avisa no formulário que publicar usa crédito', async () => {
    await render(<PromotionFormScreen businessId="b1" />);
    expect(await screen.findByText(/usa 1 crédito/)).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Publicar promoção' })).toBeOnTheScreen();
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

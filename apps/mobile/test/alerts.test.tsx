import { fireEvent, render, screen } from '@testing-library/react-native';
import { useRouter } from 'expo-router';

import { RecentAlerts } from '../components/RecentAlerts';

jest.unmock('../components/AlertBell');
jest.mock('expo-router', () => ({ useRouter: jest.fn(), useFocusEffect: jest.fn() }));
jest.mock('../lib/auth/client', () => ({
  authClient: { useSession: () => ({ data: { user: { id: 'u' } } }) },
}));
const mockRequestPage = jest.fn();
const mockRequest = jest.fn();
jest.mock('../lib/api/client', () => ({
  api: {
    requestPage: (...args: unknown[]): unknown => mockRequestPage(...args),
    request: (...args: unknown[]): unknown => mockRequest(...args),
  },
}));

const push = jest.fn();
const ID = 'b0e4c7a2-1111-4a11-8a11-0000000000d1';
const BUSINESS = 'b0e4c7a2-1111-4a11-8a11-0000000000b1';
const page = (items: unknown[]) =>
  Promise.resolve({ items, page: { limit: 3, hasMore: false, nextCursor: null } });

beforeEach(() => {
  push.mockReset();
  mockRequestPage.mockReset();
  mockRequest.mockReset().mockResolvedValue({ count: 2 });
  (useRouter as jest.Mock).mockReturnValue({ push });
});

describe('alertas na tela inicial', () => {
  it('mostra os não lidos e abre o destino marcando como lido', async () => {
    mockRequestPage.mockReturnValue(
      page([
        {
          id: ID,
          title: 'Novo pedido de orçamento',
          body: 'Há um pedido na sua categoria.',
          route: `/business/${BUSINESS}/opportunities`,
          createdAt: '2030-01-20T12:00:00.000Z',
          readAt: null,
        },
      ]),
    );
    await render(<RecentAlerts />);
    await fireEvent.press(await screen.findByRole('button', { name: /Novo pedido de orçamento/ }));
    expect(mockRequestPage).toHaveBeenCalledWith(
      '/me/notifications?limit=3&unread=true',
      expect.anything(),
    );
    expect(push).toHaveBeenCalledWith({
      pathname: '/opportunities/[businessId]',
      params: { businessId: BUSINESS },
    });
  });

  it('sem nada para ler, o bloco não aparece', async () => {
    mockRequestPage.mockReturnValue(page([]));
    await render(<RecentAlerts />);
    expect(screen.queryByText('Alertas')).toBeNull();
  });
});

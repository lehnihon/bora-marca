import { fireEvent, render, screen } from '@testing-library/react-native';
import { useRouter } from 'expo-router';

import { BusinessScreen } from '../screens/BusinessScreen';

jest.mock('expo-router', () => ({ useRouter: jest.fn() }));
let mockSession: { data: unknown } = { data: null };
jest.mock('../lib/auth/client', () => ({
  authClient: { useSession: (): { data: unknown } => mockSession },
}));
const mockRequestPage = jest.fn();
jest.mock('../lib/api/client', () => ({
  api: { requestPage: (...args: unknown[]): unknown => mockRequestPage(...args) },
}));

const push = jest.fn();
const BUSINESS = 'b0e4c7a2-1111-4a11-8a11-0000000000b1';
const page = (items: unknown[]) =>
  Promise.resolve({ items, page: { limit: 50, hasMore: false, nextCursor: null } });

beforeEach(() => {
  (useRouter as jest.Mock).mockReturnValue({ push });
  mockRequestPage.mockReset();
  push.mockReset();
  mockSession = { data: null };
});

describe('seus negócios no app', () => {
  it('visitante vê o aviso de cadastro e não chama a API', async () => {
    await render(<BusinessScreen />);
    expect(screen.getByText('O cadastro de negócios ainda não está aberto')).toBeOnTheScreen();
    expect(mockRequestPage).not.toHaveBeenCalled();
  });

  it('quem tem negócio abre a agenda dele', async () => {
    mockSession = { data: { user: { id: 'u1' } } };
    mockRequestPage.mockReturnValue(
      page([{ id: BUSINESS, name: 'Elétrica Exemplo', slug: 'eletrica-exemplo', role: 'owner' }]),
    );
    await render(<BusinessScreen />);
    await fireEvent.press(
      await screen.findByRole('button', { name: 'Agenda de Elétrica Exemplo' }),
    );
    expect(push).toHaveBeenCalledWith({
      pathname: '/agenda/[businessId]',
      params: { businessId: BUSINESS },
    });
  });

  it('conta sem negócio mantém o aviso, sem botão de agenda', async () => {
    mockSession = { data: { user: { id: 'u1' } } };
    mockRequestPage.mockReturnValue(page([]));
    await render(<BusinessScreen />);
    expect(
      await screen.findByText('O cadastro de negócios ainda não está aberto'),
    ).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /Agenda de/ })).toBeNull();
  });
});

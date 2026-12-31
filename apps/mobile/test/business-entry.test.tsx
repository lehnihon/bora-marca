import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Redirect, useRouter } from 'expo-router';

import { useAccountType } from '../hooks/useAccountType';
import { BusinessScreen } from '../screens/BusinessScreen';
import { ProEntryScreen } from '../screens/pro/ProEntryScreen';

jest.mock('expo-router', () => ({
  useRouter: jest.fn(),
  useFocusEffect: jest.fn(),
  Redirect: jest.fn(() => null),
}));
const mockRequestPage = jest.fn();
jest.mock('../lib/api/client', () => ({
  api: {
    requestPage: (...args: unknown[]): unknown => mockRequestPage(...args),
    request: () => Promise.reject(new Error('sem pontos neste teste')),
  },
}));
const mockDefault = jest.fn();
jest.mock('../lib/default-business', () => ({
  readDefaultBusiness: (): unknown => mockDefault(),
  saveDefaultBusiness: jest.fn(),
}));
jest.mock('../lib/auth/session', () => ({ endLocalSession: jest.fn() }));

const push = jest.fn();
const BUSINESS = 'b0e4c7a2-1111-4a11-8a11-0000000000b1';
const page = (items: unknown[]) =>
  Promise.resolve({ items, page: { limit: 50, hasMore: false, nextCursor: null } });

beforeEach(() => {
  (useRouter as jest.Mock).mockReturnValue({ push, replace: jest.fn() });
  (useAccountType as jest.Mock).mockReturnValue('customer');
  (Redirect as unknown as jest.Mock).mockClear();
  mockRequestPage.mockReset();
  mockDefault.mockReset().mockResolvedValue(null);
  push.mockReset();
});

describe('entrada de quem atende', () => {
  it('visitante é levado a criar uma conta de profissional', async () => {
    (useAccountType as jest.Mock).mockReturnValue('guest');
    await render(<BusinessScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Criar conta de profissional' }));
    expect(push).toHaveBeenCalledWith({
      pathname: '/sign-up',
      params: { type: 'professional' },
    });
  });

  it('conta de cliente não ganha atalho para negócio', async () => {
    await render(<BusinessScreen />);
    expect(screen.getByText('Use uma conta de profissional')).toBeOnTheScreen();
    // Só o voltar.
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Voltar' })).toBeOnTheScreen();
  });

  it('profissional sem negócio escolhe criar o perfil ou procurar o seu', async () => {
    mockRequestPage.mockReturnValue(page([]));
    await render(<ProEntryScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Criar meu perfil' }));
    expect(push).toHaveBeenCalledWith('/create-business');
    await fireEvent.press(screen.getByRole('button', { name: 'Já estou na lista' }));
    expect(push).toHaveBeenCalledWith('/find-profile');
    expect(screen.getByRole('button', { name: 'Sair da conta' })).toBeOnTheScreen();
  });

  it('profissional com um negócio entra direto nele', async () => {
    mockRequestPage.mockReturnValue(
      page([{ id: BUSINESS, name: 'Elétrica Exemplo', slug: 'eletrica-exemplo', role: 'owner' }]),
    );
    await render(<ProEntryScreen />);
    await screen.findByRole('button', { name: 'Sair da conta' }).catch(() => undefined);
    const redirect = Redirect as unknown as jest.Mock<unknown, [unknown]>;
    expect(redirect.mock.calls[0]?.[0]).toEqual({
      href: { pathname: '/pro/[businessId]', params: { businessId: BUSINESS } },
    });
  });

  it('com vários negócios, abre o escolhido por último', async () => {
    const other = 'b0e4c7a2-1111-4a11-8a11-0000000000b2';
    mockDefault.mockResolvedValue(other);
    mockRequestPage.mockReturnValue(
      page([
        { id: BUSINESS, name: 'Elétrica Exemplo', slug: 'eletrica-exemplo', role: 'owner' },
        { id: other, name: 'Padaria Exemplo', slug: 'padaria-exemplo', role: 'owner' },
      ]),
    );
    await render(<ProEntryScreen />);
    const redirect = Redirect as unknown as jest.Mock<unknown, [unknown]>;
    await waitFor(() => {
      expect(redirect.mock.calls[0]?.[0]).toEqual({
        href: { pathname: '/pro/[businessId]', params: { businessId: other } },
      });
    });
  });
});

import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useRouter } from 'expo-router';

import { ApiRequestError } from '../lib/api/errors';
import { endLocalSession } from '../lib/auth/session';
import { AccountScreen } from '../screens/account/AccountScreen';
import { EditProfileScreen } from '../screens/account/EditProfileScreen';

jest.mock('expo-router', () => ({
  useRouter: jest.fn(),
  useFocusEffect: jest.fn(),
}));
const mockRequest = jest.fn();
jest.mock('../lib/api/client', () => ({
  api: { request: (...args: unknown[]): unknown => mockRequest(...args) },
}));
jest.mock('../lib/auth/session', () => ({ endLocalSession: jest.fn() }));

const request = mockRequest;
const replace = jest.fn();

const me = {
  accountType: 'customer',
  user: { id: 'u1', email: 'pessoa@example.com', emailVerified: true, name: 'Pessoa' },
  profile: {
    id: '7f1f2b0a-1111-4222-8333-944455556666',
    photoUrl: null,
    userId: 'u1',
    displayName: 'Pessoa de Teste',
    phoneE164: null,
    locale: 'pt-BR',
    timezone: 'America/Sao_Paulo',
    quietHoursStartLocal: '22:00',
    quietHoursEndLocal: '08:00',
  },
  capabilities: { customer: true, adminRoles: [] },
};

const credits = { balance: 3, limit: 5, nextRechargeAt: null };
/** Respostas por caminho: o saldo é carregado à parte e não pode consumir as respostas da conta. */
const respond = (overrides: Record<string, () => Promise<unknown>> = {}) => {
  request.mockImplementation((path: string) => {
    const override = overrides[path];
    if (override) return override();
    if (path === '/me/credits') return Promise.resolve(credits);
    if (path === '/me/points') return Promise.reject(new Error('sem pontos neste teste'));
    if (path === '/me/favorites') return Promise.resolve([]);
    return Promise.resolve(me);
  });
};

beforeEach(() => {
  (useRouter as jest.Mock).mockReturnValue({ replace, push: jest.fn() });
  replace.mockReset();
  request.mockReset();
  (endLocalSession as jest.Mock).mockReset().mockResolvedValue(undefined);
});

describe('conta no app', () => {
  it('sair encerra a sessão local e volta ao login com aviso', async () => {
    respond();
    await render(<AccountScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Sair da conta' }));
    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith({ pathname: '/sign-in', params: { signed_out: '1' } });
    });
    expect(endLocalSession).toHaveBeenCalledTimes(1);
  });

  it('erro de rede ao carregar mostra mensagem e permite tentar de novo', async () => {
    respond({
      '/me': () =>
        Promise.reject(
          new ApiRequestError({ code: 'service_unavailable', status: 0, message: 'offline' }),
        ),
    });
    await render(<EditProfileScreen />);
    expect(await screen.findByText(/Sem conexão com o servidor/)).toBeOnTheScreen();
    respond();
    await fireEvent.press(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(await screen.findByLabelText('Telefone, opcional')).toBeOnTheScreen();
  });

  it('422 da API aparece no campo e telefone vai em E.164', async () => {
    respond({
      '/me/profile': () =>
        Promise.reject(
          new ApiRequestError({
            code: 'validation_failed',
            status: 422,
            message: 'Dados inválidos.',
            fieldErrors: [
              { path: 'phoneE164', code: 'invalid', message: 'Telefone não aceito pela API.' },
            ],
          }),
        ),
    });
    await render(<EditProfileScreen />);
    await fireEvent.changeText(await screen.findByLabelText('Telefone, opcional'), '19999998888');
    await fireEvent.press(screen.getByRole('button', { name: 'Salvar dados' }));
    expect(
      await screen.findByText('Erro: Telefone não aceito pela API.', {
        includeHiddenElements: true,
      }),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText('Telefone, opcional').props.accessibilityHint).toMatch(
      /^Erro: Telefone não aceito pela API\./,
    );
    const [, , options] = request.mock.calls.find(
      (call: unknown[]) => call[0] === '/me/profile',
    ) as [string, unknown, { body: { phoneE164: string } }];
    expect(options.body.phoneE164).toBe('+5519999998888');
  });

  it('mostra o saldo no resumo da conta, sem bloquear a tela se ele falhar', async () => {
    respond();
    const first = await render(<AccountScreen />);
    expect(await screen.findByText('3/5')).toBeOnTheScreen();
    await first.unmount();
    respond({ '/me/credits': () => Promise.reject(new Error('fora do ar')) });
    await render(<AccountScreen />);
    expect(await screen.findByRole('button', { name: 'Sair da conta' })).toBeOnTheScreen();
    expect(screen.queryByText('3/5')).toBeNull();
  });
});

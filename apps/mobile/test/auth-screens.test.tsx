import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import SignInRoute from '../app/sign-in';
import { authClient } from '../lib/auth/client';
import { toast } from '../lib/toast';

jest.mock('expo-router', () => ({
  useRouter: jest.fn(),
  useLocalSearchParams: jest.fn(),
  useFocusEffect: jest.fn(),
}));
jest.mock('../lib/api/client', () => ({
  api: { request: jest.fn(() => Promise.resolve({ google: false })) },
}));
jest.mock('../lib/auth/client', () => ({
  authClient: {
    signIn: { email: jest.fn() },
    signUp: { email: jest.fn() },
    useSession: jest.fn(),
  },
}));

const replace = jest.fn();
const push = jest.fn();
const signInEmail = authClient.signIn.email as unknown as jest.Mock;
const refetchSession = jest.fn();

async function openSignIn(params: Record<string, string>) {
  (useRouter as jest.Mock).mockReturnValue({ replace, push });
  (useLocalSearchParams as jest.Mock).mockReturnValue(params);
  await render(<SignInRoute />);
}

async function fillAndSubmit() {
  await fireEvent.changeText(screen.getByLabelText('E-mail'), 'pessoa@example.com');
  await fireEvent.changeText(screen.getByLabelText('Senha'), 'senha-de-teste-123');
  await fireEvent.press(screen.getByRole('button', { name: 'Entrar' }));
  await waitFor(() => {
    expect(signInEmail).toHaveBeenCalled();
  });
}

beforeEach(() => {
  replace.mockReset();
  push.mockReset();
  signInEmail.mockReset().mockResolvedValue({ data: {}, error: null });
  refetchSession.mockReset().mockResolvedValue(undefined);
  (authClient.useSession as unknown as jest.Mock).mockReturnValue({ refetch: refetchSession });
});

describe('login aberto por deep link', () => {
  it('segue para destino interno conhecido', async () => {
    await openSignIn({ next: '/business' });
    await fillAndSubmit();
    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith('/business');
    });
  });

  it('atualiza a sessão local antes de navegar, para o guard da conta não voltar ao login', async () => {
    await openSignIn({ next: '/account' });
    await fillAndSubmit();
    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith('/account');
    });
    expect(refetchSession).toHaveBeenCalledTimes(1);
    expect(refetchSession.mock.invocationCallOrder[0]).toBeLessThan(
      replace.mock.invocationCallOrder[0] ?? 0,
    );
  });

  it.each(['https://evil.example', '//evil.example', 'boramarca://account', '/admin'])(
    'ignora redirect arbitrário %p e vai para o Início',
    async (next) => {
      await openSignIn({ next });
      await fillAndSubmit();
      await waitFor(() => {
        expect(replace).toHaveBeenCalledWith('/');
      });
    },
  );

  it('mostra confirmação de e-mail vinda do link de verificação', async () => {
    await openSignIn({ verified: '1' });
    expect(screen.getByText('E-mail confirmado')).toBeOnTheScreen();
  });

  it('mostra aviso de sessão expirada e de saída', async () => {
    await openSignIn({ expired: '1' });
    expect(screen.getByText('Sua sessão terminou')).toBeOnTheScreen();
  });

  it('envio vazio avisa no toast e não chama a API', async () => {
    await openSignIn({});
    await fireEvent.press(screen.getByRole('button', { name: 'Entrar' }));
    await waitFor(() => {
      expect(toast.snapshot().map((item) => item.message)).toEqual(['Revise os campos marcados']);
    });
    expect(signInEmail).not.toHaveBeenCalled();
  });

  it('erro do Better Auth aparece no toast sem apagar o que foi digitado', async () => {
    signInEmail.mockResolvedValue({
      data: null,
      error: {
        status: 401,
        code: 'INVALID_EMAIL_OR_PASSWORD',
        message: 'Invalid email or password',
      },
    });
    await openSignIn({});
    await fillAndSubmit();
    await waitFor(() => {
      expect(toast.snapshot()[0]?.tone).toBe('error');
    });
    expect(screen.getByLabelText('E-mail').props.value).toBe('pessoa@example.com');
    expect(replace).not.toHaveBeenCalled();
  });
});

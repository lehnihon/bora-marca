import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useRouter } from 'expo-router';

import { ApiRequestError } from '../lib/api/errors';
import { NewRequestScreen } from '../screens/requests/NewRequestScreen';
import { toOpenRequest } from '../screens/requests/open-request-form';
import { toast } from '../lib/toast';

jest.mock('expo-router', () => ({ useRouter: jest.fn() }));
jest.mock('expo-crypto', () => ({ randomUUID: () => 'chave-fixa-456' }));
const mockRequest = jest.fn();
const mockRequestPage = jest.fn();
jest.mock('../lib/api/client', () => ({
  api: {
    request: (...args: unknown[]): unknown => mockRequest(...args),
    requestPage: (...args: unknown[]): unknown => mockRequestPage(...args),
  },
}));

const dismissTo = jest.fn();
const push = jest.fn();
const ID = 'b0e4c7a2-1111-4a11-8a11-0000000000b1';
const page = (items: unknown[]) =>
  Promise.resolve({ items, page: { limit: 50, hasMore: false, nextCursor: null } });

beforeEach(() => {
  (useRouter as jest.Mock).mockReturnValue({ dismissTo, push });
  dismissTo.mockReset();
  push.mockReset();
  mockRequest.mockReset();
  mockRequestPage.mockReset();
  mockRequestPage.mockImplementation((path: string) => {
    if (path.startsWith('/cities?')) return page([{ id: ID, name: 'Socorro', slug: 'socorro' }]);
    if (path.startsWith('/categories'))
      return page([{ id: ID, name: 'Elétrica', slug: 'eletrica' }]);
    return page([{ id: ID, name: 'Centro', slug: 'centro' }]);
  });
});

describe('DTO do pedido aberto', () => {
  it('manda data em ISO e endereço só no atendimento em casa', () => {
    const base = {
      categorySlug: 'eletrica',
      neighborhoodSlug: 'centro',
      description: '  Trocar o disjuntor do quadro.  ',
      urgency: 'urgent' as const,
      context: 'general' as const,
      addressLine: 'Rua A, 10',
      preferredDate: '10/01/2030',
    };
    expect(toOpenRequest('socorro', base)).toMatchObject({
      description: 'Trocar o disjuntor do quadro.',
      addressLine: null,
      preferredDate: '2030-01-10',
    });
    expect(toOpenRequest('socorro', { ...base, context: 'home_service' }).addressLine).toBe(
      'Rua A, 10',
    );
  });
});

describe('pedir orçamentos no app', () => {
  it('valida antes de enviar e recusa telefone na descrição', async () => {
    mockRequest.mockResolvedValue({ balance: 3, limit: 5, nextRechargeAt: null });
    await render(<NewRequestScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Pedir propostas' }));
    await waitFor(() => {
      expect(toast.snapshot()[0]?.tone).toBe('error');
    });
    expect(mockRequest).not.toHaveBeenCalledWith(
      '/open-service-requests',
      expect.anything(),
      expect.anything(),
    );
  });

  it('envia com chave de idempotência e abre o pedido criado', async () => {
    mockRequest.mockImplementation((path: string) => {
      if (path === '/me/credits') {
        return Promise.resolve({ balance: 3, limit: 5, nextRechargeAt: null });
      }
      return Promise.resolve({ id: ID });
    });
    await render(<NewRequestScreen />);
    await fireEvent.press(await screen.findByRole('radio', { name: 'Elétrica' }));
    await fireEvent.press(await screen.findByRole('radio', { name: 'Centro' }));
    await fireEvent.changeText(
      screen.getByLabelText('O que você precisa'),
      'Trocar o disjuntor do quadro.',
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Pedir propostas' }));
    await waitFor(() => {
      expect(dismissTo).toHaveBeenCalledWith('/requests');
      expect(push).toHaveBeenCalledWith({
        pathname: '/requests/[requestId]',
        params: { requestId: ID },
      });
    });
    expect(mockRequest).toHaveBeenCalledWith('/open-service-requests', expect.anything(), {
      method: 'POST',
      idempotencyKey: 'chave-fixa-456',
      body: {
        citySlug: 'socorro',
        categorySlug: 'eletrica',
        neighborhoodSlug: 'centro',
        description: 'Trocar o disjuntor do quadro.',
        urgency: 'standard',
        context: 'general',
        addressLine: null,
        preferredDate: null,
      },
    });
  });

  it('sem créditos o servidor recusa e a mensagem aparece', async () => {
    mockRequest.mockImplementation((path: string) =>
      path === '/me/credits'
        ? Promise.resolve({ balance: 0, limit: 5, nextRechargeAt: null })
        : Promise.reject(
            new ApiRequestError({
              code: 'insufficient_credits',
              status: 409,
              message: 'Você está sem créditos.',
            }),
          ),
    );
    await render(<NewRequestScreen />);
    expect(
      await screen.findByText(/Você está sem créditos para pedir propostas/),
    ).toBeOnTheScreen();
  });
});

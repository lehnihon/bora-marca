import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useRouter } from 'expo-router';

import { ApiRequestError } from '../lib/api/errors';
import { DirectRequestScreen } from '../screens/requests/DirectRequestScreen';

jest.mock('expo-router', () => ({ useRouter: jest.fn() }));
jest.mock('expo-crypto', () => ({ randomUUID: () => 'chave-fixa-789' }));
const mockRequest = jest.fn();
jest.mock('../lib/api/client', () => ({
  api: { request: (...args: unknown[]): unknown => mockRequest(...args) },
}));

const dismissTo = jest.fn();
const push = jest.fn();
const ID = 'b0e4c7a2-1111-4a11-8a11-0000000000c1';
const options = {
  businessName: 'Jardineiro Exemplo',
  businessSlug: 'jardineiro-exemplo',
  categories: [{ slug: 'jardinagem', name: 'Jardinagem' }],
  items: [],
};
const respond = (load: () => Promise<unknown>) => {
  mockRequest.mockImplementation((path: string) => {
    if (path === '/me/credits') {
      return Promise.resolve({ balance: 3, limit: 5, nextRechargeAt: null });
    }
    return path.endsWith('/request-options') ? load() : Promise.resolve({ id: ID });
  });
};

beforeEach(() => {
  (useRouter as jest.Mock).mockReturnValue({ dismissTo, push });
  dismissTo.mockReset();
  push.mockReset();
  mockRequest.mockReset();
});

describe('pedir orçamento a um negócio no app', () => {
  it('envia o pedido direto com chave de idempotência e abre o detalhe', async () => {
    respond(() => Promise.resolve(options));
    await render(<DirectRequestScreen slug="jardineiro-exemplo" />);
    await fireEvent.changeText(
      await screen.findByLabelText('O que você precisa'),
      'Podar a cerca viva do quintal.',
    );
    await fireEvent.changeText(screen.getByLabelText('Rua e número'), 'Rua das Flores, 20');
    await fireEvent.changeText(screen.getByLabelText('Bairro'), 'Centro');
    await fireEvent.press(screen.getByRole('button', { name: 'Enviar pedido' }));
    await waitFor(() => {
      expect(dismissTo).toHaveBeenCalledWith('/requests');
      expect(push).toHaveBeenCalledWith({
        pathname: '/requests/[requestId]',
        params: { requestId: ID },
      });
    });
    expect(mockRequest).toHaveBeenCalledWith('/service-requests', expect.anything(), {
      method: 'POST',
      idempotencyKey: 'chave-fixa-789',
      body: {
        businessSlug: 'jardineiro-exemplo',
        categorySlug: 'jardinagem',
        itemId: null,
        description: 'Podar a cerca viva do quintal.',
        urgency: 'standard',
        context: 'home_service',
        address: { line: 'Rua das Flores, 20', district: 'Centro' },
        destination: null,
        preferredDate: null,
      },
    });
  });

  it('avisa quem administra o negócio em vez de mostrar o formulário', async () => {
    respond(() =>
      Promise.reject(new ApiRequestError({ code: 'conflict', status: 409, message: 'x' })),
    );
    await render(<DirectRequestScreen slug="jardineiro-exemplo" />);
    expect(await screen.findByText('Este é o seu negócio')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Enviar pedido' })).toBeNull();
  });
});

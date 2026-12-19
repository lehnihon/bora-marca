import { fireEvent, render, screen } from '@testing-library/react-native';

import { ProviderQuote, RequestActions } from '../screens/requests/ProviderPanel';
import { pickDate } from './pick';

const mockRequest = jest.fn();
jest.mock('../lib/api/client', () => ({
  api: { request: (...args: unknown[]): unknown => mockRequest(...args) },
}));
jest.mock('expo-crypto', () => ({ randomUUID: () => 'chave-proposta-1' }));

const ID = 'b0e4c7a2-1111-4a11-8a11-0000000000a7';
const item = (actions: string[]) => ({ id: ID, actions, quotes: [] }) as never;

beforeEach(() => {
  mockRequest.mockReset().mockResolvedValue({ id: ID, actions: [], quotes: [] });
});

describe('profissional responde o pedido no app', () => {
  it('envia a proposta em centavos e data ISO, com chave de idempotência', async () => {
    const done = jest.fn();
    await render(<ProviderQuote item={item(['quote'])} onDone={done} />);
    await fireEvent.changeText(screen.getByLabelText('Valor total'), '15000');
    await fireEvent.changeText(
      screen.getByLabelText('O que está incluído'),
      'Troca das duas tomadas.',
    );
    await pickDate('validUntil', '2030-01-10');
    await fireEvent.press(screen.getByRole('button', { name: 'Enviar orçamento' }));
    await screen.findByRole('button', { name: 'Enviar orçamento' });
    expect(mockRequest).toHaveBeenCalledWith(
      `/service-requests/${ID}/quotes`,
      expect.anything(),
      expect.objectContaining({
        method: 'POST',
        idempotencyKey: 'chave-proposta-1',
        body: expect.objectContaining({ amountMinor: 15000, validUntil: '2030-01-10' }) as unknown,
      }),
    );
  });

  it('recusa com motivo e só mostra o que o servidor permite', async () => {
    await render(<RequestActions item={item(['decline'])} onDone={jest.fn()} />);
    expect(screen.queryByRole('button', { name: 'Cancelar pedido' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Recusar' }));
    await fireEvent.changeText(screen.getByLabelText('Motivo da recusa'), 'Fora da minha área.');
    await fireEvent.press(screen.getByRole('button', { name: 'Confirmar recusa' }));
    await screen.findByRole('button', { name: 'Recusar' });
    expect(mockRequest).toHaveBeenCalledWith(
      `/service-requests/${ID}/transitions`,
      expect.anything(),
      {
        method: 'POST',
        body: { action: 'decline', reason: 'Fora da minha área.' },
      },
    );
  });
});

import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useRouter } from 'expo-router';

import { OrdersScreen } from '../screens/orders/OrdersScreen';

jest.mock('expo-router', () => ({ useRouter: jest.fn(), useFocusEffect: jest.fn() }));
const mockRequest = jest.fn();
jest.mock('../lib/api/client', () => ({
  api: { request: (...args: unknown[]): unknown => mockRequest(...args) },
}));

const push = jest.fn();
beforeEach(() => {
  (useRouter as jest.Mock).mockReturnValue({ push });
  mockRequest.mockReset();
  push.mockReset();
});

describe('pedidos no app', () => {
  it('lista os pedidos recebidos pelo negócio e abre o detalhe', async () => {
    mockRequest.mockResolvedValue([
      {
        id: 'o1',
        number: 'A-10',
        role: 'provider',
        status: 'pending_provider',
        businessName: 'Loja alfa',
        customerName: 'Cliente',
        totalMinor: 1500,
        requestedAt: '2030-01-10T13:00:00.000Z',
        timezone: 'America/Sao_Paulo',
      },
    ]);
    await render(<OrdersScreen businessId="b1" />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Ver pedido' }));
    await waitFor(() => {
      expect(push).toHaveBeenCalledWith({
        pathname: '/orders/[orderId]',
        params: { orderId: 'o1' },
      });
    });
    expect(mockRequest).toHaveBeenCalledWith('/businesses/b1/orders', expect.anything());
  });
});

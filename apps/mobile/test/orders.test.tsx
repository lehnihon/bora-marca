import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useRouter } from 'expo-router';

import { clearCart } from '../lib/orders/cart-store';
import { OrdersScreen } from '../screens/orders/OrdersScreen';
import { ShopScreen } from '../screens/orders/ShopScreen';

jest.mock('expo-router', () => ({ useRouter: jest.fn(), useFocusEffect: jest.fn() }));
const mockRequest = jest.fn();
jest.mock('../lib/api/client', () => ({
  api: { request: (...args: unknown[]): unknown => mockRequest(...args) },
}));

const push = jest.fn();
const product = (id: string, name: string, patch: object = {}) => ({
  id,
  name,
  description: null,
  priceType: 'fixed',
  priceMinMinor: 1500,
  priceMaxMinor: null,
  priceNote: null,
  productKind: 'product',
  fulfillmentMode: 'pickup',
  minimumLeadTimeMinutes: 0,
  optionGroups: [],
  ...patch,
});
const shop = (slug: string, products: object[]) => ({
  businessName: `Loja ${slug}`,
  businessSlug: slug,
  timezone: 'America/Sao_Paulo',
  whatsappUrl: 'https://wa.me/5519990000000',
  canOrder: true,
  products,
});

beforeEach(() => {
  (useRouter as jest.Mock).mockReturnValue({ push });
  mockRequest.mockReset();
  push.mockReset();
  clearCart();
});

describe('carrinho no app', () => {
  it('soma o total e oferece o pedido; item sem preço fixo só vai pelo WhatsApp', async () => {
    mockRequest.mockResolvedValue(
      shop('alfa', [
        product('p1', 'Bolo'),
        product('p2', 'Torta', { priceType: 'on_request', priceMinMinor: null }),
      ]),
    );
    await render(<ShopScreen slug="alfa" />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Adicionar Bolo' }));
    expect(await screen.findByText(/1 no carrinho, total R\$\s15,00/)).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Registrar pedido' })).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Adicionar Torta' }));
    expect(await screen.findByText(/2 no carrinho, com valor a confirmar/)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Registrar pedido' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Preparar mensagem' })).toBeOnTheScreen();
  });

  it('item de outro negócio só entra depois da decisão de trocar', async () => {
    mockRequest.mockResolvedValue(shop('alfa', [product('p1', 'Bolo')]));
    const first = await render(<ShopScreen slug="alfa" />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Adicionar Bolo' }));
    await first.unmount();

    mockRequest.mockResolvedValue(shop('beta', [product('p9', 'Pão')]));
    await render(<ShopScreen slug="beta" />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Adicionar Pão' }));
    expect(await screen.findByText('Trocar de negócio?')).toBeOnTheScreen();
    expect(screen.getByText('Nenhum item no carrinho.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Esvaziar e adicionar' }));
    expect(await screen.findByText(/1 no carrinho/)).toBeOnTheScreen();
  });

  it('lista os pedidos de quem compra e abre o detalhe', async () => {
    mockRequest.mockResolvedValue([
      {
        id: 'o1',
        number: 'A-10',
        role: 'customer',
        status: 'pending_provider',
        businessName: 'Loja alfa',
        customerName: 'Cliente',
        totalMinor: 1500,
        requestedAt: '2030-01-10T13:00:00.000Z',
        timezone: 'America/Sao_Paulo',
      },
    ]);
    await render(<OrdersScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Ver pedido' }));
    await waitFor(() => {
      expect(push).toHaveBeenCalledWith({
        pathname: '/orders/[orderId]',
        params: { orderId: 'o1' },
      });
    });
    expect(mockRequest).toHaveBeenCalledWith('/me/orders', expect.anything());
  });
});

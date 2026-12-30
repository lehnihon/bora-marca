import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useRouter } from 'expo-router';

import { RequestScreen } from '../screens/requests/RequestScreen';
import { RequestsScreen } from '../screens/requests/RequestsScreen';
import { toast } from '../lib/toast';

jest.mock('expo-router', () => ({ useRouter: jest.fn(), useFocusEffect: jest.fn() }));
const mockRequest = jest.fn();
// As fotos têm teste próprio (`request-photos.test.tsx`).
jest.mock('../screens/requests/RequestPhotos', () => ({ RequestPhotos: () => null }));
jest.mock('../lib/api/client', () => ({
  api: { request: (...args: unknown[]): unknown => mockRequest(...args) },
}));

const push = jest.fn();
const ID = 'b0e4c7a2-1111-4a11-8a11-0000000000a1';
const QUOTE = 'b0e4c7a2-1111-4a11-8a11-0000000000a2';

const base = {
  id: ID,
  role: 'customer',
  status: 'quoted',
  mode: 'open_category',
  businessName: null,
  businessSlug: null,
  categorySlug: 'eletrica',
  categoryName: 'Elétrica',
  itemName: null,
  customerName: 'Pessoa',
  customerPhone: null,
  description: 'Trocar o disjuntor do quadro.',
  urgency: 'standard',
  context: 'general',
  district: 'Centro',
  address: null,
  destination: null,
  preferredDate: null,
  timezone: 'America/Sao_Paulo',
  quotes: [
    {
      id: QUOTE,
      version: 1,
      status: 'sent',
      amountMinor: 15000,
      currency: 'BRL',
      description: 'Troca com material incluso.',
      conditions: null,
      travelTerms: null,
      durationMinutes: null,
      proposedStartsAt: null,
      validUntil: '2030-01-20T12:00:00.000Z',
      createdAt: '2030-01-10T12:00:00.000Z',
      businessName: 'Elétrica Exemplo',
    },
  ],
  acceptedQuoteId: null,
  paymentMethod: null,
  paymentStatus: 'pending',
  onTheWayAt: null,
  arrivedAt: null,
  statusReason: null,
  disputed: false,
  inviteWave: { state: 'priority_first', standardReleaseAt: '2030-01-10T18:00:00.000Z' },
  actions: ['accept', 'cancel'],
  createdAt: '2030-01-10T12:00:00.000Z',
};

beforeEach(() => {
  (useRouter as jest.Mock).mockReturnValue({ push });
  mockRequest.mockReset();
  push.mockReset();
});

describe('pedidos de orçamento no app', () => {
  it('lista os pedidos e abre o detalhe', async () => {
    mockRequest.mockResolvedValue([base]);
    await render(<RequestsScreen />);
    expect(await screen.findByText('Elétrica · vários negócios')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: /^Ver pedido/ }));
    expect(push).toHaveBeenCalledWith({
      pathname: '/requests/[requestId]',
      params: { requestId: ID },
    });
  });

  it('sem pedidos mostra o estado vazio', async () => {
    mockRequest.mockResolvedValue([]);
    await render(<RequestsScreen />);
    expect(await screen.findByText('Você ainda não pediu propostas')).toBeOnTheScreen();
  });

  it('separa as abertas das demais nas abas', async () => {
    mockRequest.mockResolvedValue([{ ...base, status: 'completed' }]);
    await render(<RequestsScreen />);
    expect(await screen.findByText('Nenhum pedido aberto.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('tab', { name: 'Encerradas' }));
    expect(screen.getByRole('button', { name: /^Ver pedido/ })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Pedir propostas' }));
    expect(push).toHaveBeenCalledWith('/requests/new');
  });

  it('o detalhe aceita a proposta com a forma de pagamento', async () => {
    mockRequest.mockImplementation((path: string, _schema: unknown, options?: unknown) => {
      if (options) {
        const quotes = base.quotes.map((quote) => ({ ...quote, status: 'accepted' }));
        return Promise.resolve({ ...base, status: 'accepted', actions: [], quotes });
      }
      return Promise.resolve(base);
    });
    await render(<RequestScreen requestId={ID} />);
    expect(await screen.findByText(/R\$\s150,00/)).toBeOnTheScreen();
    expect(screen.queryByText(/já recebeu o seu pedido/)).toBeNull();
    await fireEvent.press(screen.getByRole('radio', { name: 'Pix' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Aceitar orçamento' }));
    await waitFor(() => {
      expect(mockRequest).toHaveBeenCalledWith(
        `/service-requests/${ID}/quotes/${QUOTE}/accept`,
        expect.anything(),
        { method: 'POST', body: { paymentMethod: 'pix' } },
      );
    });
    expect(await screen.findByText(/· aceito/)).toBeOnTheScreen();
    // O valor e o que está incluído continuam à vista depois do aceite.
    expect(screen.getByText(/R\$\s150,00/)).toBeOnTheScreen();
    expect(screen.getByText('Troca com material incluso.')).toBeOnTheScreen();
  });

  it('cancelar exige motivo e envia a transição', async () => {
    mockRequest.mockImplementation((_path: string, _schema: unknown, options?: unknown) =>
      Promise.resolve(options ? { ...base, status: 'cancelled', actions: [] } : base),
    );
    await render(<RequestScreen requestId={ID} />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Cancelar pedido' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Confirmar cancelamento' }));
    await waitFor(() => {
      expect(toast.snapshot().map((item) => item.message)).toEqual(['Revise os campos marcados']);
    });
    expect(mockRequest).toHaveBeenCalledTimes(1);
    await fireEvent.changeText(screen.getByLabelText('Motivo do cancelamento'), 'Resolvi sozinho');
    await fireEvent.press(screen.getByRole('button', { name: 'Confirmar cancelamento' }));
    await waitFor(() => {
      expect(mockRequest).toHaveBeenCalledWith(
        `/service-requests/${ID}/transitions`,
        expect.anything(),
        { method: 'POST', body: { action: 'cancel', reason: 'Resolvi sozinho' } },
      );
    });
    expect(await screen.findByText('Cancelado')).toBeOnTheScreen();
  });
});

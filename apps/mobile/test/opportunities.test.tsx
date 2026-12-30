import { Toaster } from '../components/Toaster';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { OpportunitiesScreen } from '../screens/requests/OpportunitiesScreen';
import { toCreateQuote } from '../screens/requests/quote-form';
import { toast } from '../lib/toast';
import { pickDate } from './pick';

jest.mock('expo-crypto', () => ({ randomUUID: () => 'chave-fixa-789' }));
const mockRequest = jest.fn();
jest.mock('../lib/api/client', () => ({
  api: { request: (...args: unknown[]): unknown => mockRequest(...args) },
}));

const BUSINESS = 'b0e4c7a2-1111-4a11-8a11-0000000000c1';
const REQUEST = 'b0e4c7a2-1111-4a11-8a11-0000000000c2';

const opportunity = {
  id: REQUEST,
  role: 'provider',
  status: 'submitted',
  mode: 'open_category',
  businessName: null,
  businessSlug: null,
  categorySlug: 'eletrica',
  categoryName: 'Elétrica',
  itemName: null,
  customerName: 'P. T.',
  customerPhone: null,
  description: 'Trocar o disjuntor do quadro.',
  urgency: 'urgent',
  context: 'general',
  district: 'Centro',
  address: null,
  destination: null,
  preferredDate: null,
  timezone: 'America/Sao_Paulo',
  quotes: [],
  acceptedQuoteId: null,
  paymentMethod: null,
  paymentStatus: 'pending',
  onTheWayAt: null,
  arrivedAt: null,
  statusReason: null,
  disputed: false,
  inviteWave: null,
  actions: ['quote', 'decline'],
  createdAt: '2030-01-10T12:00:00.000Z',
};

/** O botão que abre o formulário e o que envia têm o mesmo nome: o último é o do formulário. */
function lastSubmit() {
  const button = screen.getAllByRole('button', { name: 'Enviar orçamento' }).at(-1);
  if (!button) throw new Error('submit button missing');
  return button;
}

beforeEach(() => {
  mockRequest.mockReset();
});

describe('DTO da proposta', () => {
  it('manda centavos inteiros e data ISO, nunca o texto mascarado', () => {
    expect(
      toCreateQuote({
        amount: 150.5,
        description: '  Troca com material.  ',
        conditions: '',
        travelTerms: ' Sem taxa ',
        validUntil: '20/01/2030',
      }),
    ).toEqual({
      amountMinor: 15050,
      description: 'Troca com material.',
      conditions: null,
      travelTerms: 'Sem taxa',
      durationMinutes: null,
      proposedStartsAt: null,
      validUntil: '2030-01-20',
    });
  });
});

describe('oportunidades no app', () => {
  it('mostra o pedido sem dados pessoais e dispensa o convite', async () => {
    mockRequest.mockImplementation((_path: string, _schema: unknown, options?: unknown) =>
      Promise.resolve(options ? opportunity : [opportunity]),
    );
    await render(
      <>
        <OpportunitiesScreen businessId={BUSINESS} />
        <Toaster />
      </>,
    );
    expect(await screen.findByText('Elétrica · Centro')).toBeOnTheScreen();
    expect(screen.getByText(/P\. T\. · Urgente/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Dispensar' }));
    expect(await screen.findByText('Convite dispensado')).toBeOnTheScreen();
    expect(screen.queryByText('Elétrica · Centro')).toBeNull();
    expect(mockRequest).toHaveBeenLastCalledWith(
      `/businesses/${BUSINESS}/opportunities/${REQUEST}/decline`,
      expect.anything(),
      { method: 'POST' },
    );
  });

  it('silencia a categoria', async () => {
    mockRequest.mockImplementation((_path: string, _schema: unknown, options?: unknown) =>
      Promise.resolve(options ? { categorySlug: 'eletrica', enabled: false } : [opportunity]),
    );
    await render(
      <>
        <OpportunitiesScreen businessId={BUSINESS} />
        <Toaster />
      </>,
    );
    await fireEvent.press(
      await screen.findByRole('button', { name: 'Não receber desta categoria' }),
    );
    expect(
      await screen.findByText('Você não receberá novos pedidos de Elétrica'),
    ).toBeOnTheScreen();
  });

  it('valida a proposta, envia com idempotência e mostra o valor enviado', async () => {
    mockRequest.mockImplementation((_path: string, _schema: unknown, options?: unknown) =>
      Promise.resolve(
        options
          ? {
              ...opportunity,
              quotes: [
                {
                  id: REQUEST,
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
                  createdAt: '2030-01-10T13:00:00.000Z',
                  businessName: 'Elétrica Exemplo',
                },
              ],
            }
          : [opportunity],
      ),
    );
    await render(
      <>
        <OpportunitiesScreen businessId={BUSINESS} />
        <Toaster />
      </>,
    );
    await fireEvent.press(await screen.findByRole('button', { name: 'Enviar orçamento' }));
    await fireEvent.press(lastSubmit());
    await waitFor(() => {
      expect(toast.snapshot()[0]?.tone).toBe('error');
    });

    await fireEvent.changeText(screen.getByLabelText('Valor total'), '15000');
    await fireEvent.changeText(
      screen.getByLabelText('O que está incluído'),
      'Troca com material incluso.',
    );
    await pickDate('validUntil', '2030-01-20');
    await fireEvent.press(lastSubmit());
    await waitFor(() => {
      expect(mockRequest).toHaveBeenLastCalledWith(
        `/businesses/${BUSINESS}/opportunities/${REQUEST}/quotes`,
        expect.anything(),
        {
          method: 'POST',
          idempotencyKey: 'chave-fixa-789',
          body: {
            amountMinor: 15000,
            description: 'Troca com material incluso.',
            conditions: null,
            travelTerms: null,
            durationMinutes: null,
            proposedStartsAt: null,
            validUntil: '2030-01-20',
          },
        },
      );
    });
    expect(await screen.findByText('Orçamento enviado')).toBeOnTheScreen();
    expect(await screen.findByText(/Sua proposta: R\$/)).toBeOnTheScreen();
  });
});

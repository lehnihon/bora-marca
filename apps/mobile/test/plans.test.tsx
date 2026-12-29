import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Linking } from 'react-native';

import { PlanScreen } from '../screens/plans/PlanScreen';

jest.mock('expo-router', () => ({ useRouter: jest.fn(), useFocusEffect: jest.fn() }));
const mockRequest = jest.fn();
const mockPage = jest.fn();
jest.mock('../lib/api/client', () => ({
  api: {
    request: (...args: unknown[]): unknown => mockRequest(...args),
    requestPage: (...args: unknown[]): unknown => mockPage(...args),
  },
}));

const SUB = 'b0e4c7a2-1111-4a11-8a11-0000000000b1';
const offers = [
  {
    code: 'customer_pro',
    name: 'Cliente Pro',
    audience: 'customer',
    amountMinor: 1990,
    currency: 'BRL',
    cycle: 'monthly',
  },
  {
    code: 'professional_plus',
    name: 'Profissional Plus',
    audience: 'professional',
    amountMinor: null,
    currency: 'BRL',
    cycle: 'monthly',
  },
];
const empty = { customerPro: null, professional: [], monthlyCreditQuota: 0 };

function respond(plan: unknown) {
  mockRequest.mockImplementation((path: string) => {
    if (path === '/me') return Promise.resolve({ accountType: 'customer' });
    if (path === '/billing/plans') return Promise.resolve(offers);
    if (path === '/me/plan') return Promise.resolve(plan);
    if (path === '/billing/checkout')
      return Promise.resolve({ url: 'https://pay.example.test/bill_1' });
    return Promise.resolve({ id: SUB });
  });
  mockPage.mockResolvedValue({ items: [], page: {} });
}

beforeEach(() => {
  mockRequest.mockReset();
  mockPage.mockReset();
});

describe('planos no app', () => {
  it('mostra o preço e abre o checkout hospedado ao assinar', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    respond(empty);
    await render(<PlanScreen />);
    expect(await screen.findByText(/R\$\s?19,90 por mês/)).toBeOnTheScreen();
    expect(screen.getByText('Plano gratuito')).toBeOnTheScreen();
    expect(screen.queryByText('Profissional Plus')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Assinar' }));
    await waitFor(() => {
      expect(openURL).toHaveBeenCalledWith('https://pay.example.test/bill_1');
    });
  });

  it('plano ativo permite cancelar a renovação e avisa cobrança recusada', async () => {
    respond({
      ...empty,
      customerPro: {
        endsAt: '2030-02-10T12:00:00.000Z',
        subscriptionId: SUB,
        billed: true,
        cancelRequested: false,
        paymentFailed: true,
      },
    });
    await render(<PlanScreen />);
    expect(await screen.findByText('A última cobrança não foi aprovada')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Assinar' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar renovação' }));
    await waitFor(() => {
      expect(mockRequest).toHaveBeenCalledWith(
        `/billing/subscriptions/${SUB}/cancel`,
        expect.anything(),
        {
          method: 'POST',
        },
      );
    });
  });
});

import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { blockFormSchema, EVERYONE, toBlockInput } from '../screens/agenda/block-form';
import { BlocksScreen } from '../screens/agenda/BlocksScreen';
import { AppointmentScreen } from '../screens/appointments/AppointmentScreen';

jest.mock('expo-router', () => ({ useFocusEffect: jest.fn(), useRouter: jest.fn() }));
const mockRequest = jest.fn();
const mockPage = jest.fn();
jest.mock('../lib/api/client', () => ({
  api: {
    request: (...args: unknown[]): unknown => mockRequest(...args),
    requestPage: (...args: unknown[]): unknown => mockPage(...args),
  },
}));

const block = {
  id: 'b0e4c7a2-1111-4a11-8a11-0000000000e1',
  staffId: null,
  kind: 'closed',
  startsAt: '2030-01-10T13:00:00.000Z',
  endsAt: '2030-01-10T15:00:00.000Z',
  timezone: 'America/Sao_Paulo',
  reason: 'Feriado',
};

beforeEach(() => {
  mockRequest.mockReset().mockResolvedValue(block);
  mockPage
    .mockReset()
    .mockImplementation((path: string) =>
      Promise.resolve({ items: path.includes('/staff') ? [] : [block] }),
    );
});

describe('bloqueios no app', () => {
  it('manda o período no formato da API e recusa fim antes do início', () => {
    const values = {
      kind: 'closed' as const,
      allDay: false,
      staffId: EVERYONE,
      date: '10/01/2030',
      start: '10:00',
      endDate: '',
      end: '12:00',
      reason: ' ',
    };
    expect(toBlockInput(values)).toEqual({
      staffId: null,
      kind: 'closed',
      startsAt: '2030-01-10T10:00',
      endsAt: '2030-01-10T12:00',
      reason: null,
    });
    expect(blockFormSchema.safeParse({ ...values, end: '09:00' }).success).toBe(false);
  });

  it('lista o bloqueio com quem e o motivo e remove pela API', async () => {
    await render(<BlocksScreen businessId="b1" />);
    expect(await screen.findByText('Negócio inteiro · Feriado')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Remover' }));
    await waitFor(() => {
      expect(mockRequest).toHaveBeenCalledWith(
        `/businesses/b1/availability/exceptions/${block.id}`,
        expect.anything(),
        { method: 'DELETE' },
      );
    });
  });
});

const STAFF = 'b0e4c7a2-1111-4a11-8a11-0000000000c1';
const OTHER = 'b0e4c7a2-1111-4a11-8a11-0000000000c2';
const SERVICE = 'b0e4c7a2-1111-4a11-8a11-000000000001';
const appointment = {
  id: 'a1',
  businessName: 'Elétrica Exemplo',
  businessSlug: 'eletrica-exemplo',
  itemId: SERVICE,
  itemName: 'Instalação',
  businessImageUrl: null,
  customerPhotoUrl: null,
  items: [
    {
      itemId: SERVICE,
      name: 'Instalação',
      quantity: 1,
      priceType: 'on_request',
      priceMinMinor: null,
      priceMaxMinor: null,
      priceNote: null,
      currency: 'BRL',
      durationMinutes: 60,
    },
  ],
  staffName: 'Ana',
  status: 'confirmed',
  startsAt: '2030-01-10T13:00:00.000Z',
  timezone: 'America/Sao_Paulo',
  durationMinutes: 60,
  priceType: 'on_request',
  priceMinMinor: null,
  priceMaxMinor: null,
  currency: 'BRL',
  address: null,
  paymentMethod: 'pix',
  paymentStatus: 'pending',
  role: 'provider',
  customerName: 'Cliente Exemplo',
  customerPhone: null,
  notes: null,
  statusReason: null,
  cancellationPolicy: null,
  disputed: false,
  awaitingUpdate: false,
  conflict: false,
  proposal: null,
  actions: ['reassign'],
};

describe('troca de profissional no app', () => {
  it('oferece a troca quando há mais de um e envia o escolhido', async () => {
    mockRequest.mockImplementation((path: string) =>
      Promise.resolve(
        path.endsWith('/booking')
          ? {
              items: [
                {
                  id: SERVICE,
                  staff: [
                    { id: STAFF, name: 'Ana' },
                    { id: OTHER, name: 'Bia' },
                  ],
                },
              ],
            }
          : appointment,
      ),
    );
    await render(<AppointmentScreen appointmentId="a1" />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Trocar profissional' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Bia' }));
    await fireEvent.press(
      screen.getAllByRole('button', { name: 'Trocar profissional' }).at(-1) as never,
    );
    await waitFor(() => {
      expect(mockRequest).toHaveBeenCalledWith('/appointments/a1/staff', expect.anything(), {
        method: 'POST',
        body: { staffId: OTHER },
      });
    });
  });
});

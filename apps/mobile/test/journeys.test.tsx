import { forgetBookingOptions } from '../lib/api/booking-options';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useRouter } from 'expo-router';

import { ApiRequestError } from '../lib/api/errors';
import { AppointmentScreen } from '../screens/appointments/AppointmentScreen';
import { celebration } from '../lib/celebration';
import { toast } from '../lib/toast';
import { BookingScreen } from '../screens/appointments/BookingScreen';
import { SearchScreen } from '../screens/search/SearchScreen';
import { initialSearch, searchQuery } from '../screens/search/search-form';

import { dayLabel } from '../lib/calendar';
import { nextDays } from '../lib/dates';
jest.mock('expo-router', () => ({ useRouter: jest.fn(), useFocusEffect: jest.fn() }));
jest.mock('expo-crypto', () => ({ randomUUID: () => 'chave-fixa-123' }));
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
const page = (items: unknown[]) =>
  Promise.resolve({ items, page: { limit: 50, hasMore: false, nextCursor: null } });

const service = {
  id: 'b0e4c7a2-1111-4a11-8a11-000000000001',
  name: 'Instalação',
  description: null,
  photoUrl: null,
  action: 'book' as const,
  durationMinutes: 60,
  priceType: 'on_request' as const,
  priceMinMinor: null,
  priceMaxMinor: null,
  priceNote: null,
  currency: 'BRL',
  cancellationPolicy: null,
  fulfillment: 'at_business' as const,
  staff: [],
};

const appointment = {
  id: 'b0e4c7a2-1111-4a11-8a11-0000000000a1',
  businessName: 'Elétrica Exemplo',
  businessSlug: 'eletrica-exemplo',
  itemName: 'Instalação',
  businessImageUrl: null,
  items: [
    {
      itemId: service.id,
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
  staffName: null,
  status: 'confirmed',
  startsAt: '2030-01-10T13:00:00.000Z',
  timezone: 'America/Sao_Paulo',
  durationMinutes: 60,
  priceType: 'on_request',
  priceMinMinor: null,
  priceMaxMinor: null,
  priceNote: null,
  currency: 'BRL',
  cancellationPolicy: null,
  address: null,
  paymentMethod: 'pix',
  paymentStatus: 'pending',
  role: 'customer',
  notes: null,
  statusReason: null,
  disputed: false,
  awaitingUpdate: false,
  conflict: false,
  proposal: null,
  actions: ['cancel'],
};

beforeEach(() => {
  forgetBookingOptions();
  (useRouter as jest.Mock).mockReturnValue({ dismissTo, push, setParams: jest.fn() });
  mockRequest.mockReset().mockResolvedValue([]);
  mockRequestPage.mockReset();
  dismissTo.mockReset();
});

const today = nextDays(1, 'America/Sao_Paulo')[0]?.value ?? '';

/** O dia é escolhido no calendário; a escolha leva aos horários. */
async function pickDay() {
  // Um item só já vem escolhido.
  await fireEvent.press(await screen.findByRole('button', { name: 'Escolher dia' }));
  await fireEvent.press(await screen.findByRole('button', { name: dayLabel(today) }));
}

describe('busca no app', () => {
  it('só envia os filtros escolhidos', () => {
    expect(searchQuery(initialSearch('socorro'))).toBe('');
    expect(
      searchQuery({ ...initialSearch('socorro'), q: ' fio ', price: 'on_request' }, 'abc'),
    ).toBe('q=fio&price=on_request&cursor=abc');
  });

  it('lista quem atende e não oferece contratação a perfil sem responsável', async () => {
    mockRequestPage.mockImplementation((path: string) => {
      if (path.startsWith('/cities?')) {
        return page([
          { id: 'c1', slug: 'socorro', name: 'Socorro', timezone: 'America/Sao_Paulo' },
        ]);
      }
      if (path.startsWith('/categories') || path.includes('/neighborhoods')) return page([]);
      return page([
        {
          id: 'n1',
          name: 'Pintor Exemplo',
          slug: 'pintor-exemplo',
          description: null,
          logoUrl: null,
          coverUrl: null,
          coverAlt: null,
          galleryUrls: [],
          galleryAlts: [],
          unclaimed: true,
          professional: false,
          verified: false,
          hasWhatsapp: false,
          distanceBucket: null,
          bookable: false,
          items: [],
        },
      ]);
    });
    await render(<SearchScreen />);
    expect(await screen.findByText('Pintor Exemplo')).toBeOnTheScreen();
    expect(screen.getByText(/Perfil não verificado/)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /^Marcar horário com/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'WhatsApp' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Pedir orçamento' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Avaliações' })).toBeNull();
  });

  it('a linha do profissional não tem botões e mostra o destaque e o cadastro', async () => {
    mockRequestPage.mockImplementation((path: string) => {
      if (path.startsWith('/cities?')) {
        return page([
          { id: 'c1', slug: 'socorro', name: 'Socorro', timezone: 'America/Sao_Paulo' },
        ]);
      }
      if (path.startsWith('/categories') || path.includes('/neighborhoods')) return page([]);
      return page([
        {
          id: 'n2',
          name: 'Jardineiro Exemplo',
          slug: 'jardineiro-exemplo',
          description: null,
          logoUrl: null,
          coverUrl: null,
          coverAlt: null,
          galleryUrls: [],
          galleryAlts: [],
          unclaimed: false,
          professional: true,
          verified: true,
          hasWhatsapp: true,
          distanceBucket: null,
          bookable: false,
          items: [],
        },
      ]);
    });
    await render(<SearchScreen />);
    const row = await screen.findByRole('button', { name: /, Destaque, Cadastro verificado$/ });
    expect(screen.queryByText('Atende sob consulta')).toBeNull();
    expect(screen.queryByRole('button', { name: 'WhatsApp' })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Marcar horário com/ })).toBeNull();
    await fireEvent.press(row);
    expect(push).toHaveBeenCalledWith(expect.objectContaining({ pathname: '/profiles/[slug]' }));
  });
});

describe('marcação no app', () => {
  it('o calendário trava o dia sem horário e dá para voltar uma etapa', async () => {
    mockRequest.mockImplementation((path: string) => {
      if (path.endsWith('/booking')) {
        return Promise.resolve({
          businessSlug: 'eletrica-exemplo',
          businessName: 'Elétrica Exemplo',
          timezone: 'America/Sao_Paulo',
          whatsappUrl: null,
          items: [service, { ...service, id: `${service.id.slice(0, -1)}2`, name: 'Revisão' }],
        });
      }
      return Promise.resolve([]);
    });
    await render(<BookingScreen slug="eletrica-exemplo" />);
    expect(await screen.findByLabelText('Etapa 1 de 4')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Adicionar Instalação' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Escolher dia' }));

    expect(await screen.findByText('Sem horários neste mês')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: `${dayLabel(today)}, sem horários` })).toBeDisabled();
    await fireEvent.press(screen.getByRole('button', { name: 'Etapa anterior' }));
    expect(screen.getByLabelText('Etapa 1 de 4')).toBeOnTheScreen();
  });

  it('vindo de Marcar com o horário, a confirmação é a quinta etapa', async () => {
    mockRequest.mockImplementation((path: string) => {
      if (path.endsWith('/booking')) {
        return Promise.resolve({
          businessSlug: 'eletrica-exemplo',
          businessName: 'Elétrica Exemplo',
          timezone: 'America/Sao_Paulo',
          whatsappUrl: null,
          items: [service],
        });
      }
      if (path.includes('/days?')) return Promise.resolve([today]);
      return Promise.resolve([
        { startsAt: '2030-01-10T13:00:00.000Z', localStart: '2030-01-10T10:00' },
      ]);
    });
    await render(
      <BookingScreen
        slug="eletrica-exemplo"
        preset={{
          items: `${service.id}:1`,
          date: today,
          startsAt: '2030-01-10T13:00:00.000Z',
          from: 'marcar',
        }}
      />,
    );
    expect(await screen.findByLabelText('Etapa 5 de 5')).toBeTruthy();
    // Sem segunda busca: o horário já veio escolhido.
    expect(mockRequest.mock.calls.some(([path]) => String(path).includes('/slots?'))).toBe(false);
  });

  it('vindo de Marcar, o voltar do fim e o cancelar devolvem para a aba', async () => {
    mockRequest.mockImplementation((path: string) => {
      if (path.endsWith('/booking')) {
        return Promise.resolve({
          businessSlug: 'eletrica-exemplo',
          businessName: 'Elétrica Exemplo',
          timezone: 'America/Sao_Paulo',
          whatsappUrl: null,
          items: [service],
        });
      }
      if (path.includes('/days?')) return Promise.resolve([today]);
      if (path.includes('/slots?')) {
        return Promise.resolve([
          { startsAt: '2030-01-10T13:00:00.000Z', localStart: '2030-01-10T10:00' },
        ]);
      }
      return Promise.resolve(appointment);
    });
    const back = jest.fn();
    (useRouter as jest.Mock).mockReturnValue({
      dismissTo,
      push,
      back,
      canGoBack: () => true,
      setParams: jest.fn(),
    });
    await render(<BookingScreen slug="eletrica-exemplo" preset={{ from: 'marcar' }} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Etapa anterior' }));
    expect(back).toHaveBeenCalled();
    await pickDay();
    await fireEvent.press(await screen.findByRole('radio', { name: '10:00' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
    expect(dismissTo).toHaveBeenCalledWith('/book');
  });

  it('pede o horário escolhido com chave de idempotência e abre o detalhe', async () => {
    mockRequest.mockImplementation((path: string) => {
      if (path.endsWith('/booking')) {
        return Promise.resolve({
          businessSlug: 'eletrica-exemplo',
          businessName: 'Elétrica Exemplo',
          timezone: 'America/Sao_Paulo',
          whatsappUrl: null,
          items: [service],
        });
      }
      if (path.includes('/days?')) return Promise.resolve([today]);
      if (path.includes('/slots?')) {
        return Promise.resolve([
          { startsAt: '2030-01-10T13:00:00.000Z', localStart: '2030-01-10T10:00' },
        ]);
      }
      return Promise.resolve(appointment);
    });
    await render(<BookingScreen slug="eletrica-exemplo" />);
    await pickDay();
    await fireEvent.press(await screen.findByRole('radio', { name: '10:00' }));
    // Desistir volta ao começo sem enviar nada.
    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('button', { name: 'Reservar este horário' })).toBeNull();
    expect(mockRequest.mock.calls.some(([path]) => path === '/appointments')).toBe(false);
    await pickDay();
    await fireEvent.press(await screen.findByRole('radio', { name: '10:00' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Pix' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Reservar este horário' }));

    await waitFor(() => {
      expect(dismissTo).toHaveBeenCalledWith('/appointments');
      expect(push).toHaveBeenCalledWith({
        pathname: '/appointments/[appointmentId]',
        params: { appointmentId: appointment.id },
      });
    });
    // A comemoração substitui o aviso rápido.
    expect(celebration.snapshot()?.kind).toBe('appointment');
    expect(toast.snapshot()).toEqual([]);
    expect(mockRequest).toHaveBeenCalledWith('/appointments', expect.anything(), {
      method: 'POST',
      idempotencyKey: 'chave-fixa-123',
      body: {
        businessSlug: 'eletrica-exemplo',
        items: [{ itemId: service.id, quantity: 1 }],
        paymentMethod: 'pix',
        notes: null,
        staffId: null,
        startsAt: '2030-01-10T13:00:00.000Z',
        expectedTotalMinor: null,
      },
    });
  });

  it('no limite de horários mostra o motivo e leva a Meus horários para cancelar', async () => {
    mockRequest.mockImplementation((path: string) => {
      if (path.endsWith('/booking')) {
        return Promise.resolve({
          businessSlug: 'eletrica-exemplo',
          businessName: 'Elétrica Exemplo',
          timezone: 'America/Sao_Paulo',
          whatsappUrl: null,
          items: [service],
        });
      }
      if (path.includes('/days?')) return Promise.resolve([today]);
      if (path.includes('/slots?')) {
        return Promise.resolve([
          { startsAt: '2030-01-10T13:00:00.000Z', localStart: '2030-01-10T10:00' },
        ]);
      }
      return Promise.reject(
        new ApiRequestError({
          code: 'booking_limit_reached',
          status: 409,
          message: 'Você já tem 3 horários marcados. Cancele um para marcar outro.',
        }),
      );
    });
    await render(<BookingScreen slug="eletrica-exemplo" />);
    await pickDay();
    await fireEvent.press(await screen.findByRole('radio', { name: '10:00' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Pix' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Reservar este horário' }));

    await fireEvent.press(
      await screen.findByRole('button', { name: 'Ver meus horários para cancelar um' }),
    );
    expect(push).toHaveBeenCalledWith('/appointments');
    expect(dismissTo).not.toHaveBeenCalled();
  });
});

describe('horário no app', () => {
  it('cancelar exige motivo e envia a transição', async () => {
    mockRequest.mockResolvedValueOnce(appointment);
    await render(<AppointmentScreen appointmentId={appointment.id} />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Cancelar' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar horário' }));
    await waitFor(() => {
      expect(toast.snapshot().map((item) => item.message)).toEqual(['Revise os campos marcados']);
    });
    expect(mockRequest).toHaveBeenCalledTimes(1);

    mockRequest.mockResolvedValueOnce({ ...appointment, status: 'cancelled', actions: [] });
    await fireEvent.changeText(
      screen.getByLabelText('Motivo do cancelamento'),
      'Não vou conseguir ir',
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar horário' }));
    expect(await screen.findByText('Cancelado')).toBeOnTheScreen();
    expect(mockRequest).toHaveBeenLastCalledWith(
      `/appointments/${appointment.id}/transitions`,
      expect.anything(),
      { method: 'POST', body: { action: 'cancel', reason: 'Não vou conseguir ir' } },
    );
  });
});

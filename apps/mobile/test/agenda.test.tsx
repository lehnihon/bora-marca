import { Toaster } from '../components/Toaster';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useRouter } from 'expo-router';

import { agendaRange, todayIn } from '../lib/agenda-range';
import { AgendaScreen } from '../screens/agenda/AgendaScreen';
import { agendaQuery, initialAgendaFilters } from '../screens/agenda/agenda-form';

jest.mock('expo-router', () => ({ useRouter: jest.fn(), useFocusEffect: jest.fn() }));
const mockRequest = jest.fn();
jest.mock('../lib/api/client', () => ({
  api: { request: (...args: unknown[]): unknown => mockRequest(...args) },
}));

const push = jest.fn();
const requestedPaths = () => mockRequest.mock.calls.map((call: unknown[]) => String(call[0]));
const BUSINESS = 'b0e4c7a2-1111-4a11-8a11-0000000000b1';
const STAFF = 'b0e4c7a2-1111-4a11-8a11-0000000000c1';
const SERVICE = 'b0e4c7a2-1111-4a11-8a11-000000000001';

const appointment = {
  id: 'b0e4c7a2-1111-4a11-8a11-0000000000a1',
  businessName: 'Elétrica Exemplo',
  businessSlug: 'eletrica-exemplo',
  itemId: SERVICE,
  itemName: 'Instalação',
  staffId: STAFF,
  staffName: 'Ana',
  status: 'confirmed',
  startsAt: '2030-01-10T13:00:00.000Z',
  endsAt: '2030-01-10T14:00:00.000Z',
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
  paymentReportedBy: null,
  role: 'provider',
  customerName: 'Cliente Exemplo',
  customerPhone: null,
  notes: null,
  statusReason: null,
  disputed: false,
  awaitingUpdate: false,
  conflict: true,
  proposal: null,
  actions: [],
};

const agenda = (appointments: unknown[]) => ({
  businessName: 'Elétrica Exemplo',
  timezone: 'America/Sao_Paulo',
  canSeeAll: true,
  staff: [{ id: STAFF, name: 'Ana' }],
  items: [{ id: SERVICE, name: 'Instalação' }],
  locations: [],
  operationalAlerts: null,
  appointments,
});

beforeEach(() => {
  (useRouter as jest.Mock).mockReturnValue({ push });
  mockRequest.mockReset();
  push.mockReset();
});

describe('intervalo da agenda', () => {
  it('dia, semana (começa na segunda) e mês', () => {
    expect(agendaRange('day', '2030-01-10')).toEqual({
      from: '2030-01-10',
      days: 1,
      previous: '2030-01-09',
      next: '2030-01-11',
    });
    // 10/01/2030 é quinta-feira.
    expect(agendaRange('week', '2030-01-10')).toEqual({
      from: '2030-01-07',
      days: 7,
      previous: '2029-12-31',
      next: '2030-01-14',
    });
    expect(agendaRange('month', '2030-02-15')).toEqual({
      from: '2030-02-01',
      days: 28,
      previous: '2030-01-01',
      next: '2030-03-01',
    });
    expect(agendaRange('month', '2028-02-10').days).toBe(29);
  });

  it('usa o dia civil do fuso do negócio perto da meia-noite', () => {
    const instant = new Date('2030-01-10T02:30:00Z');
    expect(todayIn('America/Sao_Paulo', instant)).toBe('2030-01-09');
    expect(todayIn('UTC', instant)).toBe('2030-01-10');
  });

  it('só envia os filtros escolhidos e descarta situação desconhecida', () => {
    const range = { from: '2030-01-07', days: 7 };
    expect(agendaQuery(range, initialAgendaFilters)).toBe('from=2030-01-07&days=7');
    expect(
      agendaQuery(range, {
        ...initialAgendaFilters,
        staffId: STAFF,
        status: 'confirmed',
        mine: true,
      }),
    ).toBe(`from=2030-01-07&days=7&staffId=${STAFF}&status=confirmed&mine=true`);
    expect(agendaQuery(range, { ...initialAgendaFilters, status: 'invalido' })).toBe(
      'from=2030-01-07&days=7',
    );
  });
});

describe('agenda no app', () => {
  it('lista o dia com situação em texto, inclusive conflito, e abre o detalhe', async () => {
    mockRequest.mockResolvedValue(agenda([appointment]));
    await render(
      <>
        <AgendaScreen businessId={BUSINESS} />
        <Toaster />
      </>,
    );
    expect(await screen.findByText(/Cliente Exemplo · Ana/)).toBeOnTheScreen();
    expect(screen.getByText(/Confirmado · conflita com um bloqueio/)).toBeOnTheScreen();
    expect(requestedPaths()[0]).toMatch(
      new RegExp(`^/me/businesses/${BUSINESS}/agenda\\?from=\\d{4}-\\d{2}-\\d{2}&days=1$`),
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Ver detalhes' }));
    expect(push).toHaveBeenCalledWith({
      pathname: '/appointments/[appointmentId]',
      params: { appointmentId: appointment.id },
    });
  });

  it('troca a visão e pede o intervalo da semana', async () => {
    mockRequest.mockResolvedValue(agenda([]));
    await render(
      <>
        <AgendaScreen businessId={BUSINESS} />
        <Toaster />
      </>,
    );
    expect(await screen.findByText('Nenhum horário neste período')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('tab', { name: 'Semana' }));
    await waitFor(() => {
      expect(requestedPaths().at(-1)).toMatch(/days=7$/);
    });
    await fireEvent.press(screen.getByRole('tab', { name: 'Mês' }));
    await waitFor(() => {
      expect(requestedPaths().at(-1)).toMatch(/from=\d{4}-\d{2}-01&days=(28|29|30|31)$/);
    });
  });

  it('mostra erro da API com nova tentativa, sem lista vazia', async () => {
    mockRequest.mockRejectedValueOnce(new Error('falhou'));
    await render(
      <>
        <AgendaScreen businessId={BUSINESS} />
        <Toaster />
      </>,
    );
    expect(await screen.findByRole('button', { name: 'Tentar novamente' })).toBeOnTheScreen();
    expect(screen.queryByText('Nenhum horário neste período')).toBeNull();
  });

  it('quem pode escolhe receber os lembretes da equipe', async () => {
    mockRequest.mockResolvedValue({ ...agenda([]), operationalAlerts: false });
    await render(
      <>
        <AgendaScreen businessId={BUSINESS} />
        <Toaster />
      </>,
    );
    await fireEvent.press(
      await screen.findByRole('checkbox', { name: /lembretes dos atendimentos/ }),
    );
    mockRequest.mockResolvedValue({ enabled: true });
    await fireEvent.press(screen.getByRole('button', { name: 'Salvar avisos' }));
    expect(await screen.findByText('Avisos salvos')).toBeOnTheScreen();
    expect(mockRequest).toHaveBeenCalledWith(
      `/me/businesses/${BUSINESS}/operational-alerts`,
      expect.anything(),
      { method: 'PUT', body: { enabled: true } },
    );
  });
});

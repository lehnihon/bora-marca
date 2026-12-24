import { Toaster } from '../components/Toaster';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { useRouter } from 'expo-router';

import { destinationOf, NotificationsScreen } from '../screens/notifications/NotificationsScreen';

jest.mock('expo-router', () => ({ useRouter: jest.fn(), useFocusEffect: jest.fn() }));
const mockRequestPage = jest.fn();
const mockRequest = jest.fn();
jest.mock('../lib/api/client', () => ({
  api: {
    requestPage: (...args: unknown[]): unknown => mockRequestPage(...args),
    request: (...args: unknown[]): unknown => mockRequest(...args),
  },
}));

const push = jest.fn();
const ID = 'b0e4c7a2-1111-4a11-8a11-0000000000d1';
const item = (patch: object) => ({
  id: ID,
  title: 'Lembrete de horário marcado',
  body: 'Elétrica Exemplo: amanhã às 10:00.',
  route: `/appointments/${ID}`,
  createdAt: '2030-01-20T12:00:00.000Z',
  readAt: null,
  ...patch,
});
const page = (items: unknown[]) =>
  Promise.resolve({ items, page: { limit: 50, hasMore: false, nextCursor: null } });

beforeEach(() => {
  push.mockReset();
  mockRequestPage.mockReset();
  mockRequest.mockReset().mockResolvedValue({
    reminders: { push: { enabled: true, offsetsMinutes: [1440] } },
  });
  (useRouter as jest.Mock).mockReturnValue({ push });
});

describe('caixa de avisos no app', () => {
  it('lista os avisos e abre o horário pelo destino conhecido', async () => {
    mockRequestPage.mockReturnValue(page([item({})]));
    await render(
      <>
        <NotificationsScreen />
        <Toaster />
      </>,
    );
    expect(await screen.findByText('Lembrete de horário marcado')).toBeOnTheScreen();
    expect(screen.getByText(/Não lido/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: /Lembrete de horário marcado/ }));
    expect(mockRequest).toHaveBeenCalledWith(`/me/notifications/${ID}/read`, expect.anything(), {
      method: 'POST',
    });
    expect(push).toHaveBeenCalledWith({
      pathname: '/appointments/[appointmentId]',
      params: { appointmentId: ID },
    });
  });

  it('sem avisos, explica; caminho desconhecido não vira botão', async () => {
    mockRequestPage.mockReturnValue(page([]));
    await render(
      <>
        <NotificationsScreen />
        <Toaster />
      </>,
    );
    expect(await screen.findByText('Nenhum alerta por enquanto')).toBeOnTheScreen();
    expect(destinationOf('/admin/tudo')).toBeNull();
    expect(destinationOf('https://x.test/appointments/' + ID)).toBeNull();
    expect(destinationOf(null)).toBeNull();
  });

  it('a oportunidade do profissional abre a tela do negócio', () => {
    expect(destinationOf(`/business/${ID}/opportunities`)).toEqual({
      pathname: '/opportunities/[businessId]',
      params: { businessId: ID },
    });
  });

  it('mostra os lembretes salvos e grava a escolha', async () => {
    mockRequestPage.mockReturnValue(page([]));
    await render(
      <>
        <NotificationsScreen />
        <Toaster />
      </>,
    );
    const hour = await screen.findByRole('checkbox', { name: 'Lembrar 1 hora antes' });
    expect(screen.getByRole('checkbox', { name: 'Lembrar 1 dia antes' })).toBeChecked();
    await fireEvent.press(hour);
    await fireEvent.press(screen.getByRole('button', { name: 'Salvar preferências' }));
    expect(await screen.findByText('Preferências salvas')).toBeOnTheScreen();
    expect(mockRequest).toHaveBeenLastCalledWith(
      '/me/notification-preferences',
      expect.anything(),
      {
        method: 'PUT',
        body: { reminders: { push: { enabled: true, offsetsMinutes: [1440, 60] } } },
      },
    );
  });
});

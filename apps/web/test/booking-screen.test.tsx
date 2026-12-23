import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { dayLabel } from '../lib/calendar';
import { nextDays } from '../lib/dates';
import { BookingScreen } from '../screens/appointments/BookingScreen';

const request = vi.fn();
vi.mock('../lib/api/client', () => ({
  api: { request: (...args: unknown[]): unknown => request(...args) },
}));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

const today = nextDays(1, 'America/Sao_Paulo')[0]?.value ?? '';
const options = {
  businessSlug: 'eletrica-exemplo',
  businessName: 'Elétrica Exemplo',
  timezone: 'America/Sao_Paulo',
  items: [
    {
      id: 'b0e4c7a2-1111-4a11-8a11-000000000001',
      name: 'Instalação',
      durationMinutes: 60,
      priceType: 'on_request' as const,
      priceMinMinor: null,
      priceMaxMinor: null,
      priceNote: null,
      currency: 'BRL',
      cancellationPolicy: null,
      fulfillment: 'at_business' as const,
      staff: [],
    },
  ],
};
const slot = { startsAt: '2030-01-10T13:00:00.000Z', localStart: '2030-01-10T10:00' };

beforeEach(() => {
  request.mockReset().mockImplementation((path: string) => {
    return Promise.resolve(path.includes('/days?') ? [today] : [slot]);
  });
});
afterEach(() => {
  vi.clearAllMocks();
});

describe('agendamento em etapas', () => {
  it('com um só serviço começa no dia, avança ao horário e volta', async () => {
    render(<BookingScreen options={options} />);
    expect(screen.getByText('Etapa 1 de 3')).toBeTruthy();
    const day = await screen.findByRole('button', { name: dayLabel(today) });
    fireEvent.click(day);
    fireEvent.click(await screen.findByRole('button', { name: '10:00' }));
    expect(await screen.findByText('Etapa 3 de 3')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Etapa anterior' }));
    expect(screen.getByText('Etapa 2 de 3')).toBeTruthy();
  });

  it('dia sem horário fica desabilitado', async () => {
    request.mockResolvedValue([]);
    render(<BookingScreen options={options} />);
    expect(await screen.findByText('Sem horários neste mês.')).toBeTruthy();
    const day = screen.getByRole('button', { name: `${dayLabel(today)}, sem horários` });
    expect(day.hasAttribute('disabled')).toBe(true);
  });

  it('horário vindo de Marcar que já foi ocupado fica na escolha com aviso', async () => {
    render(<BookingScreen options={options} preset={{ date: today, time: '09:00' }} />);
    await waitFor(() => {
      expect(screen.getByText(/não está mais livre/)).toBeTruthy();
    });
    expect(screen.getByText('Etapa 2 de 3')).toBeTruthy();
  });
});

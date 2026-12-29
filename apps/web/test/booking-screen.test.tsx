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
  whatsappUrl: null,
  items: [
    {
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

const chosen = `${options.items[0]?.id ?? ''}:1`;

describe('marcar em etapas', () => {
  it('um item só já vem no carrinho, avança até a confirmação e volta', async () => {
    render(<BookingScreen options={options} />);
    expect(screen.getByText('Etapa 1 de 4')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Escolher dia' }));
    fireEvent.click(await screen.findByRole('button', { name: dayLabel(today) }));
    fireEvent.click(await screen.findByRole('button', { name: '10:00' }));
    expect(await screen.findByText('Etapa 4 de 4')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Etapa anterior' }));
    expect(screen.getByText('Etapa 3 de 4')).toBeTruthy();
  });

  it('soma as unidades no carrinho e sem item não avança', () => {
    render(<BookingScreen options={options} />);
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar Instalação' }));
    expect(screen.getByText('2 itens')).toBeTruthy();
    expect(screen.getByText('a combinar')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Tirar uma unidade de Instalação' }));
    fireEvent.click(screen.getByRole('button', { name: 'Tirar uma unidade de Instalação' }));
    expect(screen.getByRole('button', { name: 'Escolher dia' }).hasAttribute('disabled')).toBe(
      true,
    );
  });

  it('só produto sem preço fixo é combinado pelo WhatsApp', () => {
    const [first] = options.items;
    if (!first) throw new Error('fixture');
    const product = {
      ...first,
      action: 'order' as const,
      durationMinutes: 0,
    };
    render(
      <BookingScreen
        options={{ ...options, whatsappUrl: 'https://wa.me/5519999999999', items: [product] }}
      />,
    );
    const link = screen.getByRole('link', { name: 'Combinar pelo WhatsApp' });
    expect(decodeURIComponent(link.getAttribute('href') ?? '')).toContain('- 1x Instalação');
    expect(screen.queryByRole('button', { name: 'Escolher dia' })).toBeNull();
  });

  it('dia sem horário fica desabilitado', async () => {
    request.mockResolvedValue([]);
    render(<BookingScreen options={options} preset={{ items: chosen }} />);
    expect(await screen.findByText('Sem horários neste mês.')).toBeTruthy();
    const day = screen.getByRole('button', { name: `${dayLabel(today)}, sem horários` });
    expect(day.hasAttribute('disabled')).toBe(true);
  });

  it('horário vindo de Marcar que já foi ocupado fica na escolha com aviso', async () => {
    render(
      <BookingScreen options={options} preset={{ items: chosen, date: today, time: '09:00' }} />,
    );
    await waitFor(() => {
      expect(screen.getByText(/não está mais livre/)).toBeTruthy();
    });
    expect(screen.getByText('Etapa 3 de 4')).toBeTruthy();
  });
});

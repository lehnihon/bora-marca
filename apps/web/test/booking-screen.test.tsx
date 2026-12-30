import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { dayLabel } from '../lib/calendar';
import { celebration } from '../lib/celebration';
import { nextDays } from '../lib/dates';
import { ApiRequestError } from '../lib/api/errors';
import { toast } from '../lib/toast';
import { BookingScreen } from '../screens/appointments/BookingScreen';

const request = vi.fn();
vi.mock('../lib/api/client', () => ({
  api: { request: (...args: unknown[]): unknown => request(...args) },
}));
const replace = vi.fn();
const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push, replace, back: vi.fn() }) }));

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
  window.history.replaceState(null, '', '/profiles/eletrica-exemplo/book');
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
    expect(await screen.findByText('Etapa 3 de 4')).toBeTruthy();
  });

  it('o voltar do navegador recua uma etapa e o avançar retorna, sem pular o que falta', async () => {
    render(<BookingScreen options={options} />);
    fireEvent.click(screen.getByRole('button', { name: 'Escolher dia' }));
    fireEvent.click(await screen.findByRole('button', { name: dayLabel(today) }));
    fireEvent.click(await screen.findByRole('button', { name: '10:00' }));
    expect(window.location.search).toContain('step=confirm');
    window.history.back();
    expect(await screen.findByText('Etapa 3 de 4')).toBeTruthy();
    window.history.back();
    expect(await screen.findByText('Etapa 2 de 4')).toBeTruthy();
    window.history.back();
    expect(await screen.findByText('Etapa 1 de 4')).toBeTruthy();
    window.history.forward();
    expect(await screen.findByText('Etapa 2 de 4')).toBeTruthy();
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

  it('horário ocupado no envio volta à escolha com aviso e a contagem da marcação', async () => {
    render(
      <BookingScreen
        options={options}
        preset={{ items: chosen, date: today, startsAt: slot.startsAt, from: 'marcar' }}
      />,
    );
    fireEvent.click(screen.getByRole('radio', { name: 'Pix' }));
    request.mockImplementation((path: string) =>
      path === '/appointments'
        ? Promise.reject(
            new ApiRequestError({
              code: 'conflict',
              status: 409,
              message: 'Esse horário não está mais livre.',
            }),
          )
        : Promise.resolve([slot]),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Reservar este horário' }));
    expect(await screen.findByText(/não está mais livre/)).toBeTruthy();
    expect(screen.getByText('Etapa 3 de 4')).toBeTruthy();
  });

  it('cancelar na última etapa volta à primeira sem nada escolhido nem gravado', async () => {
    render(<BookingScreen options={options} />);
    fireEvent.click(screen.getByRole('button', { name: 'Escolher dia' }));
    fireEvent.click(await screen.findByRole('button', { name: dayLabel(today) }));
    fireEvent.click(await screen.findByRole('button', { name: '10:00' }));
    fireEvent.click(await screen.findByRole('radio', { name: 'Pix' }));
    const calls = request.mock.calls.length;
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(await screen.findByText('Etapa 1 de 4')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Reservar este horário' })).toBeNull();
    // Nada de etapa antiga para trás no histórico.
    expect(window.location.search).not.toContain('step=');
    expect(request.mock.calls.length).toBe(calls);
  });

  it('cancelar uma marcação começada em Marcar volta para lá', async () => {
    render(<BookingScreen options={options} preset={{ from: 'marcar' }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Escolher dia' }));
    fireEvent.click(await screen.findByRole('button', { name: dayLabel(today) }));
    fireEvent.click(await screen.findByRole('button', { name: '10:00' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Cancelar' }));
    await waitFor(() => {
      expect(push).toHaveBeenCalledWith('/book');
    });
  });

  it('o voltar da primeira etapa devolve para a tela de onde se veio', () => {
    const back = vi.spyOn(window.history, 'back').mockImplementation(() => undefined);
    vi.spyOn(window.history, 'length', 'get').mockReturnValue(3);
    render(<BookingScreen options={options} preset={{ from: 'marcar' }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Voltar' }));
    expect(push).not.toHaveBeenCalled();
    back.mockRestore();
  });

  it('vindo de Marcar com o horário, abre na quinta etapa sem buscar a grade', () => {
    render(
      <BookingScreen
        options={options}
        preset={{ items: chosen, date: today, startsAt: slot.startsAt, from: 'marcar' }}
      />,
    );
    expect(screen.getByRole('button', { name: 'Reservar este horário' })).toBeTruthy();
    expect(request).not.toHaveBeenCalled();
    expect(screen.getByText('Etapa 5 de 5')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Voltar' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Etapa anterior' })).toBeNull();
  });

  it('produto com horário vindo de Marcar envia o pedido com o horário local', async () => {
    const [first] = options.items;
    if (!first) throw new Error('fixture');
    const product = {
      ...first,
      action: 'order' as const,
      durationMinutes: 0,
      priceType: 'fixed' as const,
      priceMinMinor: 1000,
    };
    render(
      <BookingScreen
        options={{ ...options, items: [product] }}
        preset={{ items: chosen, date: today, startsAt: slot.startsAt, from: 'marcar' }}
      />,
    );
    fireEvent.click(screen.getByRole('radio', { name: 'Pix' }));
    request.mockResolvedValue({ id: 'novo' });
    fireEvent.click(screen.getByRole('button', { name: 'Fazer pedido' }));
    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith('/orders/novo?created=1');
    });
    expect(request.mock.calls.at(-1)?.[2]).toMatchObject({
      body: { requestedAt: '2030-01-10T10:00' },
    });
  });

  it('ao reservar, comemora no lugar do aviso rápido e abre o detalhe', async () => {
    render(<BookingScreen options={options} />);
    fireEvent.click(screen.getByRole('button', { name: 'Escolher dia' }));
    fireEvent.click(await screen.findByRole('button', { name: dayLabel(today) }));
    fireEvent.click(await screen.findByRole('button', { name: '10:00' }));
    fireEvent.click(await screen.findByRole('radio', { name: 'Pix' }));
    request.mockResolvedValue({ id: 'novo' });
    fireEvent.click(screen.getByRole('button', { name: 'Reservar este horário' }));
    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith('/appointments/novo?created=1');
    });
    expect(celebration.snapshot()?.kind).toBe('appointment');
    expect(toast.snapshot()).toEqual([]);
  });
});

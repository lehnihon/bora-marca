import type { Appointment, Order } from '@bora-marca/contracts';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { AppointmentsScreen } from '../screens/appointments/AppointmentsScreen';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock('../components/AlertBell', () => ({ AlertBell: () => null }));

const appointment = {
  id: 'a1',
  status: 'confirmed',
  role: 'customer',
  businessName: 'Elétrica Exemplo',
  itemName: 'Instalação',
  staffName: null,
  startsAt: '2030-01-12T13:00:00.000Z',
  endsAt: '2030-01-12T14:00:00.000Z',
  timezone: 'America/Sao_Paulo',
  awaitingUpdate: false,
} as Appointment;

const order = {
  id: 'o1',
  role: 'customer',
  status: 'pending_provider',
  businessName: 'Doceria Exemplo',
  items: [{ name: 'Brigadeiro', quantity: 3, lineTotalMinor: 1500 }],
  requestedAt: '2030-01-11T13:00:00.000Z',
  timezone: 'America/Sao_Paulo',
} as Order;

const now = new Date('2030-01-01T00:00:00.000Z');
const links = () =>
  screen
    .getAllByRole('link')
    .map((link) => link.getAttribute('href'))
    .filter((href) => /\/(appointments|orders)\//.test(href ?? ''));

describe('agenda do cliente', () => {
  it('mistura horários e pedidos numa lista só, por data', () => {
    render(<AppointmentsScreen items={[appointment]} orders={[order]} now={now} />);
    expect(links()).toEqual(['/orders/o1', '/appointments/a1']);
    expect(screen.getByText('Pedido · 3 itens · Doceria Exemplo')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Encomendas' })).toBeNull();
  });

  it('pedido concluído vai para os anteriores', () => {
    const done: Order = { ...order, status: 'completed' };
    const { unmount } = render(<AppointmentsScreen items={[]} orders={[done]} now={now} />);
    expect(screen.getByText('Nada marcado ainda.')).toBeTruthy();
    unmount();
    render(<AppointmentsScreen items={[]} orders={[done]} past now={now} />);
    expect(links()).toEqual(['/orders/o1']);
  });
});

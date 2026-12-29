import type { Appointment, Order } from '@bora-marca/contracts';
import Link from 'next/link';

import { type AgendaRow, AgendaRows } from '../../components/AgendaRows';
import { ButtonLink } from '../../components/ButtonLink';
import { PageHeading } from '../../components/PageHeading';
import { cn } from '../../lib/cn';
import { routes } from '../../lib/navigation';
import { orderTone } from '../../lib/status-tones';
import { formatWhen, ORDER_STATUS } from '../orders/labels';
import { appointmentRow } from './AppointmentList';

const OPEN = new Set(['pending_provider', 'confirmed', 'on_the_way', 'in_progress']);
const CLOSED_ORDERS = new Set(['completed', 'cancelled', 'rejected', 'expired']);

function orderRow(order: Order): AgendaRow {
  const count = order.items.reduce((sum, item) => sum + item.quantity, 0);
  return {
    id: order.id,
    href: `${routes.orders}/${order.id}`,
    at: order.requestedAt,
    timeZone: order.timezone,
    title: formatWhen(order.requestedAt, order.timezone),
    detail: `Pedido · ${String(count)} ${count === 1 ? 'item' : 'itens'} · ${order.businessName}`,
    status: ORDER_STATUS[order.status],
    tone: orderTone(order.status),
  };
}

/** Tudo que o cliente marcou, por data, separado entre o que vem e o que passou. */
export function AppointmentsScreen({
  items,
  orders = [],
  past = false,
  now = new Date(),
}: {
  readonly items: readonly Appointment[];
  readonly orders?: readonly Order[];
  readonly past?: boolean;
  readonly now?: Date;
}) {
  const upcoming = (item: Appointment) => OPEN.has(item.status) && new Date(item.endsAt) > now;
  const rows = [
    ...items
      .filter((item) => upcoming(item) !== past)
      .map((item) => ({ at: item.startsAt, row: appointmentRow(item) })),
    ...orders
      .filter((order) => order.role === 'customer' && CLOSED_ORDERS.has(order.status) === past)
      .map((order) => ({ at: order.requestedAt, row: orderRow(order) })),
  ]
    .sort((a, b) => (past ? -1 : 1) * a.at.localeCompare(b.at))
    .map((entry) => entry.row);
  const tabs = [
    { href: routes.appointments, label: 'Próximos', current: !past },
    { href: `${routes.appointments}?when=past`, label: 'Anteriores', current: past },
  ];
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <PageHeading title="Agenda" bell />
      <nav aria-label="Período">
        <ul className="grid grid-cols-2 gap-1 rounded-lg bg-subtle p-1">
          {tabs.map((tab) => (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={tab.current ? 'page' : undefined}
                className={cn(
                  'flex min-h-11 items-center justify-center rounded-md font-semibold hover:no-underline',
                  tab.current ? 'bg-raised text-ink shadow-sm' : 'text-ink-secondary',
                )}
              >
                {tab.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {rows.length > 0 ? (
        <AgendaRows rows={rows} />
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-ink-secondary">
            {past ? 'Nada anterior por aqui.' : 'Nada marcado ainda.'}
          </p>
          {past ? null : <ButtonLink href={routes.book}>Marcar</ButtonLink>}
        </div>
      )}
    </div>
  );
}

import type { Appointment, Order } from '@bora-marca/contracts';
import Link from 'next/link';

import { PageHeading } from '../../components/PageHeading';
import { cn } from '../../lib/cn';
import { LAUNCH_CITY, routes } from '../../lib/navigation';
import { OrdersScreen } from '../orders/OrdersScreen';
import { AppointmentList } from './AppointmentList';

const OPEN = new Set(['pending_provider', 'confirmed', 'on_the_way', 'in_progress']);
const CLOSED_ORDERS = new Set(['picked_up', 'delivered', 'cancelled', 'rejected', 'expired']);

/** Horários e encomendas do cliente, separados entre o que vem e o que passou. */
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
  const appointments = items
    .filter((item) => upcoming(item) !== past)
    .sort((a, b) => (past ? -1 : 1) * a.startsAt.localeCompare(b.startsAt));
  const mine = orders.filter(
    (order) => order.role === 'customer' && CLOSED_ORDERS.has(order.status) === past,
  );
  const tabs = [
    { href: routes.appointments, label: 'Próximos', current: !past },
    { href: `${routes.appointments}?when=past`, label: 'Anteriores', current: past },
  ];
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <PageHeading title="Agenda" city={LAUNCH_CITY} />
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
      <section aria-label="Horários" className="flex flex-col gap-3">
        <h2 className="font-brand text-xl font-semibold text-ink">Horários</h2>
        {appointments.length === 0 ? (
          <p className="text-ink-secondary">
            {past ? 'Nenhum horário anterior.' : 'Nenhum horário marcado.'}
          </p>
        ) : (
          <AppointmentList items={appointments} />
        )}
      </section>
      {mine.length > 0 ? <OrdersScreen title="Encomendas" items={mine} empty="" nested /> : null}
    </div>
  );
}

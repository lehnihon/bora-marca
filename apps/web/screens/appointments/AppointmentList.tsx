import type { Appointment } from '@bora-marca/contracts';
import Link from 'next/link';

import { routes } from '../../lib/navigation';
import { formatTime, formatWhen, statusText } from './labels';

export function AppointmentList({
  items,
  timeOnly = false,
}: {
  readonly items: readonly Appointment[];
  readonly timeOnly?: boolean;
}) {
  return (
    <ul className="divide-y divide-border-subtle border-y border-border-subtle">
      {items.map((item) => (
        <li key={item.id} className="flex flex-col gap-1 py-3">
          <Link
            href={`${routes.appointments}/${item.id}`}
            className="min-h-11 w-fit font-semibold break-words text-brand-primary underline"
          >
            {timeOnly
              ? `${formatTime(item.startsAt, item.timezone)}–${formatTime(item.endsAt, item.timezone)}`
              : formatWhen(item.startsAt, item.timezone)}
            {' · '}
            {item.serviceName}
          </Link>
          <p className="break-words text-ink">
            {item.role === 'provider' ? item.customerName : item.businessName}
            {item.staffName ? ` · ${item.staffName}` : ''}
          </p>
          <p className="text-ink-secondary">{statusText(item)}</p>
        </li>
      ))}
    </ul>
  );
}

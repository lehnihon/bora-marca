import type { Appointment } from '@bora-marca/contracts';
import Link from 'next/link';

import { DateSquare } from '../../components/DateSquare';
import { ChevronIcon } from '../../components/icons';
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
        <li key={item.id}>
          <Link
            href={`${routes.appointments}/${item.id}`}
            className="flex items-center gap-3 py-3 text-ink no-underline hover:bg-subtle hover:no-underline"
          >
            {timeOnly ? null : <DateSquare at={item.startsAt} timeZone={item.timezone} />}
            <span className="flex min-w-0 flex-1 flex-col break-words">
              <span className="font-semibold">
                {timeOnly
                  ? `${formatTime(item.startsAt, item.timezone)}–${formatTime(item.endsAt, item.timezone)}`
                  : formatWhen(item.startsAt, item.timezone)}
              </span>
              <span>
                {item.serviceName} ·{' '}
                {item.role === 'provider' ? item.customerName : item.businessName}
                {item.staffName ? ` · ${item.staffName}` : ''}
              </span>
              <span className="text-sm text-ink-secondary">{statusText(item)}</span>
            </span>
            <ChevronIcon />
          </Link>
        </li>
      ))}
    </ul>
  );
}

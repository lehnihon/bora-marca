import type { Order } from '@bora-marca/contracts';
import Link from 'next/link';

import { DateSquare } from '../../components/DateSquare';
import { ChevronIcon } from '../../components/icons';
import { PageHeading } from '../../components/PageHeading';
import { routes } from '../../lib/navigation';
import { formatAmount } from '../../lib/price';
import { formatWhen, ORDER_STATUS } from './labels';

export function OrdersScreen({
  title,
  items,
  empty,
}: {
  readonly title: string;
  readonly items: readonly Order[];
  readonly empty: string;
}) {
  return (
    <div className="flex flex-col gap-4">
      <PageHeading back="/account" title={title} />
      {items.length === 0 ? <p>{empty}</p> : null}
      <ul className="flex flex-col divide-y divide-border-subtle">
        {items.map((order) => (
          <li key={order.id}>
            <Link
              href={`${routes.orders}/${order.id}`}
              className="press-row flex items-center gap-3 py-3 text-ink no-underline hover:bg-subtle hover:no-underline"
            >
              <DateSquare at={order.requestedAt} timeZone={order.timezone} />
              <span className="flex min-w-0 flex-1 flex-col break-words">
                <span className="font-semibold">
                  Pedido {order.number} · {order.customerName}
                </span>
                <span className="text-sm text-ink-secondary">
                  {ORDER_STATUS[order.status]} · {formatAmount(order.totalMinor)} · para{' '}
                  {formatWhen(order.requestedAt, order.timezone)}
                </span>
              </span>
              <ChevronIcon />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

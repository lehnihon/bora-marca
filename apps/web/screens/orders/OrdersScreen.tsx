import type { Order } from '@bora-marca/contracts';
import Link from 'next/link';

import { PageHeading } from '../../components/PageHeading';
import { routes } from '../../lib/navigation';
import { formatAmount } from './cart';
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
    <div className="flex max-w-xl flex-col gap-4">
      <PageHeading title={title} />
      {items.length === 0 ? <p>{empty}</p> : null}
      <ul className="flex flex-col divide-y divide-border-subtle">
        {items.map((order) => (
          <li key={order.id} className="flex flex-col gap-1 py-4">
            <Link
              href={`${routes.orders}/${order.id}`}
              className="font-semibold break-words text-ink underline"
            >
              Pedido {order.number} ·{' '}
              {order.role === 'provider' ? order.customerName : order.businessName}
            </Link>
            <p className="text-sm text-ink-secondary">
              {ORDER_STATUS[order.status]} · {formatAmount(order.totalMinor)} · retirada{' '}
              {formatWhen(order.requestedAt, order.timezone)}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

import type { Order } from '@bora-marca/contracts';
import Link from 'next/link';

import { DateSquare } from '../../components/DateSquare';
import { ChevronIcon } from '../../components/icons';
import { PageHeading } from '../../components/PageHeading';
import { routes } from '../../lib/navigation';
import { formatAmount } from './cart';
import { formatWhen, ORDER_STATUS } from './labels';

export function OrdersScreen({
  title,
  items,
  empty,
  nested = false,
}: {
  /** Dentro de outra tela: o título vira subtítulo. */
  readonly nested?: boolean;
  readonly title: string;
  readonly items: readonly Order[];
  readonly empty: string;
}) {
  return (
    <div className="flex max-w-xl flex-col gap-4">
      {nested ? (
        <h2 className="font-brand text-xl font-semibold text-ink">{title}</h2>
      ) : (
        <PageHeading title={title} />
      )}
      {items.length === 0 ? <p>{empty}</p> : null}
      <ul className="flex flex-col divide-y divide-border-subtle">
        {items.map((order) => (
          <li key={order.id}>
            <Link
              href={`${routes.orders}/${order.id}`}
              className="flex items-center gap-3 py-3 text-ink no-underline hover:bg-subtle hover:no-underline"
            >
              <DateSquare at={order.requestedAt} timeZone={order.timezone} />
              <span className="flex min-w-0 flex-1 flex-col break-words">
                <span className="font-semibold">
                  Pedido {order.number} ·{' '}
                  {order.role === 'provider' ? order.customerName : order.businessName}
                </span>
                <span className="text-sm text-ink-secondary">
                  {ORDER_STATUS[order.status]} · {formatAmount(order.totalMinor)} · retirada{' '}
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

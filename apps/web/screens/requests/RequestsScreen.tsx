import type { ServiceRequest } from '@bora-marca/contracts';
import Link from 'next/link';

import { PageHeading } from '../../components/PageHeading';
import { routes } from '../../lib/navigation';
import { formatDate, REQUEST_STATUS } from './labels';

export function RequestsScreen({
  title,
  items,
  empty,
  askHref,
}: {
  readonly title: string;
  readonly items: readonly ServiceRequest[];
  readonly empty: string;
  readonly askHref?: string;
}) {
  return (
    <div className="flex max-w-xl flex-col gap-4">
      <PageHeading title={title} />
      {askHref ? (
        <Link
          href={askHref}
          className="inline-flex min-h-11 w-fit items-center text-brand-primary underline"
        >
          Pedir orçamentos a vários profissionais
        </Link>
      ) : null}
      {items.length === 0 ? <p>{empty}</p> : null}
      <ul className="flex flex-col divide-y divide-border-subtle">
        {items.map((item) => (
          <li key={item.id} className="flex flex-col gap-1 py-4">
            <Link
              href={`${routes.requests}/${item.id}`}
              className="font-semibold break-words text-ink underline"
            >
              {item.categoryName} ·{' '}
              {item.role === 'provider'
                ? item.customerName
                : (item.businessName ?? 'vários negócios')}
            </Link>
            <p className="text-sm text-ink-secondary">
              {REQUEST_STATUS[item.status]} · pedido em {formatDate(item.createdAt, item.timezone)}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

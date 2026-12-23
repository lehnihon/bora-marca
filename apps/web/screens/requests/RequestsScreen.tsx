import type { ServiceRequest } from '@bora-marca/contracts';
import Link from 'next/link';
import type { ReactNode } from 'react';

import { ButtonLink } from '../../components/ButtonLink';
import { PageHeading } from '../../components/PageHeading';
import { routes } from '../../lib/navigation';
import { formatDate, REQUEST_STATUS } from './labels';

export function RequestsScreen({
  title,
  items,
  empty,
  askHref,
  lead,
  children,
  bell = false,
  listTitle,
}: {
  readonly bell?: boolean;
  readonly listTitle?: string;
  readonly lead?: string;
  readonly children?: ReactNode;
  readonly title: string;
  readonly items: readonly ServiceRequest[];
  readonly empty: string;
  readonly askHref?: string;
}) {
  return (
    <div className="flex max-w-xl flex-col gap-4">
      <PageHeading title={title} bell={bell} />
      {children}
      {lead ? <p className="text-ink-secondary">{lead}</p> : null}
      {askHref ? <ButtonLink href={askHref}>Pedir propostas</ButtonLink> : null}
      {listTitle ? (
        <h2 className="font-brand text-xl font-semibold text-ink">{listTitle}</h2>
      ) : null}
      {items.length === 0 ? <p>{empty}</p> : null}
      <ul className="flex flex-col divide-y divide-border-subtle">
        {items.map((item) => (
          <li key={item.id} className="flex flex-col gap-1 py-4">
            <Link
              href={`${routes.requests}/${item.id}`}
              className="font-semibold break-words text-ink"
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

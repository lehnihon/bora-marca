import type { ServiceRequest } from '@bora-marca/contracts';
import Link from 'next/link';
import type { ReactNode } from 'react';

import { PlusIcon } from '../../components/icons';
import { PageHeading } from '../../components/PageHeading';
import { CustomerRequests } from './CustomerRequests';
import { RequestCard } from './RequestCard';

export function RequestsScreen({
  title,
  items,
  empty,
  askHref,
  lead,
  children,
  bell = false,
  tabs = false,
  back,
}: {
  readonly bell?: boolean;
  /** Lista do cliente: abas por momento do pedido. */
  readonly tabs?: boolean;
  readonly back?: string;
  readonly lead?: string;
  readonly children?: ReactNode;
  readonly title: string;
  readonly items: readonly ServiceRequest[];
  readonly empty: string;
  readonly askHref?: string;
}) {
  return (
    <div className={`flex flex-col gap-4 ${askHref ? 'pb-20 md:pb-0' : ''}`}>
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <PageHeading title={title} info={lead} bell={bell} back={back} />
        </div>
        {/* No celular flutua no canto; no computador fica ao lado do título. */}
        {askHref ? (
          <Link
            href={askHref}
            aria-label="Pedir propostas"
            className="fixed right-4 bottom-[calc(6rem+env(safe-area-inset-bottom))] z-30 flex size-14 items-center justify-center rounded-full bg-action-primary text-inverse shadow-lg hover:bg-ink hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus md:static md:size-11 md:shrink-0 md:shadow-none"
          >
            <PlusIcon />
          </Link>
        ) : null}
      </div>
      {children}
      {items.length === 0 ? <p>{empty}</p> : null}
      {tabs && items.length > 0 ? <CustomerRequests items={items} /> : null}
      {!tabs && items.length > 0 ? (
        <ul className="flex flex-col gap-3">
          {items.map((item) => (
            <li key={item.id}>
              <RequestCard item={item} />
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

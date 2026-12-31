import type { ServiceRequest } from '@bora-marca/contracts';
import type { ReactNode } from 'react';

import { ListHeading } from '../../components/ListHeading';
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
      <ListHeading
        title={title}
        info={lead}
        bell={bell}
        back={back}
        addHref={askHref}
        addLabel="Pedir propostas"
      />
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

import type { ServiceRequest } from '@bora-marca/contracts';
import Link from 'next/link';

import { StatusPill } from '../../components/StatusPill';
import { routes } from '../../lib/navigation';
import { requestTone } from '../../lib/status-tones';
import { formatDate, REQUEST_STATUS } from './labels';

/** Quantos negócios mandaram proposta que ainda vale ou foi aceita. */
function received(item: ServiceRequest) {
  const count = item.quotes.filter(
    (quote) => quote.status === 'sent' || quote.status === 'accepted',
  ).length;
  if (count === 0) return 'Nenhuma proposta ainda';
  return count === 1 ? '1 proposta' : `${String(count)} propostas`;
}

/** Um pedido na lista; o cartão inteiro abre o detalhe. */
export function RequestCard({ item }: { readonly item: ServiceRequest }) {
  return (
    <Link
      href={`${routes.requests}/${item.id}`}
      className="flex flex-col gap-2 rounded-lg border border-border-subtle bg-raised p-4 text-ink hover:bg-subtle hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
    >
      <StatusPill tone={requestTone(item.status)} label={REQUEST_STATUS[item.status]} />
      <span className="font-brand text-lg font-semibold break-words">
        {item.categoryName} ·{' '}
        {item.role === 'provider' ? item.customerName : (item.businessName ?? 'vários negócios')}
      </span>
      <span className="text-sm text-ink-secondary">
        Pedido em {formatDate(item.createdAt, item.timezone)} · {received(item)}
      </span>
    </Link>
  );
}

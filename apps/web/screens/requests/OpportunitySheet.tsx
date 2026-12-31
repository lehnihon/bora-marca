'use client';

import type { ServiceRequest } from '@bora-marca/contracts';

import { Sheet } from '../../components/Sheet';
import { formatAmount, formatDate, URGENCY } from './labels';
import { QuoteForm } from './RequestForms';

export const opportunityTitle = (item: ServiceRequest) =>
  `${item.categoryName} · ${item.district ?? item.customerName}`;

export const opportunityMeta = (item: ServiceRequest) =>
  `${item.customerName} · ${URGENCY[item.urgency]} · pedido em ${formatDate(item.createdAt, item.timezone)}`;

export const sentQuote = (item: ServiceRequest) =>
  item.quotes.find((quote) => quote.status === 'sent');

/** O pedido inteiro e o formulário da proposta, em um painel. */
export function OpportunitySheet({
  businessId,
  item,
  onClose,
  onSent,
}: {
  readonly businessId: string;
  readonly item: ServiceRequest;
  readonly onClose: () => void;
  readonly onSent: (next: ServiceRequest) => void;
}) {
  const mine = sentQuote(item);
  return (
    <Sheet
      title={opportunityTitle(item)}
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <p className="text-sm text-ink-secondary">{opportunityMeta(item)}</p>
      <p className="break-words whitespace-pre-line">{item.description}</p>
      {mine ? (
        <p className="font-semibold text-ink">Sua proposta: {formatAmount(mine.amountMinor)}</p>
      ) : null}
      <QuoteForm
        requestId={item.id}
        path={`/businesses/${businessId}/opportunities/${item.id}/quotes`}
        revision={Boolean(mine)}
        onDone={onSent}
      />
    </Sheet>
  );
}

import type { ServiceRequest } from '@bora-marca/contracts';
import { Text } from 'react-native';

import { Sheet } from '../../components/Sheet';
import { formatAmount, formatShortDate } from '../../lib/requests';
import { text } from '../../lib/theme';
import { URGENCY } from './open-request-form';
import { QuoteForm } from './QuoteForm';

export const opportunityTitle = (item: ServiceRequest) =>
  `${item.categoryName} · ${item.district ?? item.customerName}`;

export const opportunityMeta = (item: ServiceRequest) =>
  `${item.customerName} · ${URGENCY[item.urgency]} · pedido em ${formatShortDate(item.createdAt, item.timezone)}`;

export const sentQuote = (item: ServiceRequest) =>
  item.quotes.find((quote) => quote.status === 'sent');

/** O pedido inteiro e o formulário da proposta; quem não está aberto não monta nada. */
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
    <Sheet title={opportunityTitle(item)} onClose={onClose}>
      <Text style={text.small}>{opportunityMeta(item)}</Text>
      <Text style={text.body}>{item.description}</Text>
      {mine ? <Text style={text.label}>Sua proposta: {formatAmount(mine.amountMinor)}</Text> : null}
      <QuoteForm
        path={`/businesses/${encodeURIComponent(businessId)}/opportunities/${item.id}/quotes`}
        revision={Boolean(mine)}
        onDone={onSent}
      />
    </Sheet>
  );
}

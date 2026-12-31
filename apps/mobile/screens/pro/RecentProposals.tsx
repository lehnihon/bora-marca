import type { ServiceRequest } from '@bora-marca/contracts';
import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '../../components/Button';
import { ListGroup } from '../../components/ListGroup';
import { ListRow } from '../../components/ListRow';
import { Section } from '../../components/Section';
import { formatShortDate } from '../../lib/requests';
import { useRouter } from '../../lib/router';
import { theme } from '../../lib/theme';
import { OpportunitySheet } from '../requests/OpportunitySheet';

/** Os três pedidos abertos mais recentes; sem nenhum, o bloco não aparece. */
export function RecentProposals({
  businessId,
  requests,
  onSent,
}: {
  readonly businessId: string;
  readonly requests: readonly ServiceRequest[];
  /** Recarrega a lista depois de uma proposta enviada. */
  readonly onSent: () => void;
}) {
  const router = useRouter();
  const [openId, setOpenId] = useState<string | null>(null);
  const selected = requests.find((item) => item.id === openId);
  if (requests.length === 0) return null;
  const open = () => {
    router.push({ pathname: '/opportunities/[businessId]', params: { businessId } });
  };
  const latest = [...requests].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 3);
  return (
    <Section title="Últimas propostas">
      <View style={{ gap: theme.space[2] }}>
        <ListGroup>
          {latest.map((item) => (
            <ListRow
              key={item.id}
              title={`${item.categoryName} · ${item.district ?? item.customerName}`}
              detail={`Pedido em ${formatShortDate(item.createdAt, item.timezone)}${
                item.quotes.some((quote) => quote.status === 'sent') ? ' · respondido' : ''
              }`}
              icon="chatbubbles-outline"
              onPress={() => {
                setOpenId(item.id);
              }}
            />
          ))}
        </ListGroup>
        <Button label="Ver todas as propostas" variant="text" compact onPress={open} />
      </View>
      {selected ? (
        <OpportunitySheet
          businessId={businessId}
          item={selected}
          onClose={() => {
            setOpenId(null);
          }}
          onSent={() => {
            setOpenId(null);
            onSent();
          }}
        />
      ) : null}
    </Section>
  );
}

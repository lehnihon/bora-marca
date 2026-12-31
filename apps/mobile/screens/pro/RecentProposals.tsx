import type { ServiceRequest } from '@bora-marca/contracts';
import { View } from 'react-native';

import { Button } from '../../components/Button';
import { ListGroup } from '../../components/ListGroup';
import { ListRow } from '../../components/ListRow';
import { Section } from '../../components/Section';
import { formatShortDate } from '../../lib/requests';
import { useRouter } from '../../lib/router';
import { theme } from '../../lib/theme';

/** Os três pedidos abertos mais recentes; sem nenhum, o bloco não aparece. */
export function RecentProposals({
  businessId,
  requests,
}: {
  readonly businessId: string;
  readonly requests: readonly ServiceRequest[];
}) {
  const router = useRouter();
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
              onPress={open}
            />
          ))}
        </ListGroup>
        <Button label="Ver todas as propostas" variant="text" compact onPress={open} />
      </View>
    </Section>
  );
}

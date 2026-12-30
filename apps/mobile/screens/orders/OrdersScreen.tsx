import { orderSchema } from '@bora-marca/contracts';
import { Text } from 'react-native';
import { z } from 'zod';

import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { Heading } from '../../components/Heading';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { StatusBadge } from '../../components/StatusBadge';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { formatAmount } from '../../lib/price';
import { formatWhen, ORDER_STATUS } from '../../lib/orders/labels';
import { orderTone } from '../../lib/status-tones';
import { text } from '../../lib/theme';
import { useRouter } from '../../lib/router';

/** Caixa de pedidos do negócio; os pedidos de quem compra ficam na Agenda. */
export function OrdersScreen({ businessId }: { readonly businessId: string }) {
  const router = useRouter();
  const path = `/businesses/${encodeURIComponent(businessId)}/orders`;
  const { resource, reload } = useResource(path, () => api.request(path, z.array(orderSchema)));
  return (
    <Screen>
      <Heading back title="Pedidos recebidos" />
      <ResourceView
        shape="cards"
        resource={resource}
        loading="Carregando os pedidos…"
        onRetry={reload}
      >
        {(orders) =>
          orders.length === 0 ? (
            <EmptyState icon="bag-handle-outline" title="Nenhum pedido ainda" />
          ) : (
            <>
              {orders.map((order) => (
                <Card key={order.id}>
                  <StatusBadge tone={orderTone(order.status)} label={ORDER_STATUS[order.status]} />
                  <Text style={text.label}>
                    Pedido {order.number} · {order.customerName}
                  </Text>
                  <Text style={text.small}>
                    {formatAmount(order.totalMinor)} · para{' '}
                    {formatWhen(order.requestedAt, order.timezone)}
                  </Text>
                  <Button
                    label="Ver pedido"
                    variant="secondary"
                    hint={`Pedido ${order.number}`}
                    onPress={() => {
                      router.push({
                        pathname: '/orders/[orderId]',
                        params: { orderId: order.id },
                      });
                    }}
                  />
                </Card>
              ))}
            </>
          )
        }
      </ResourceView>
    </Screen>
  );
}

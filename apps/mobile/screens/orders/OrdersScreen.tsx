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
import { formatAmount } from '../../lib/orders/cart';
import { formatWhen, ORDER_STATUS } from '../../lib/orders/labels';
import { orderTone } from '../../lib/status-tones';
import { text } from '../../lib/theme';
import { useRouter } from '../../lib/router';

/** Sem `businessId`, os pedidos de quem compra; com ele, a caixa de pedidos do negócio. */
export function OrdersScreen({ businessId }: { readonly businessId?: string }) {
  const router = useRouter();
  const path = businessId ? `/businesses/${encodeURIComponent(businessId)}/orders` : '/me/orders';
  const { resource, reload } = useResource(path, () => api.request(path, z.array(orderSchema)));
  return (
    <Screen>
      <Heading title={businessId ? 'Pedidos recebidos' : 'Meus pedidos'} />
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
                    Pedido {order.number} ·{' '}
                    {order.role === 'provider' ? order.customerName : order.businessName}
                  </Text>
                  <Text style={text.small}>
                    {formatAmount(order.totalMinor)} · retirada{' '}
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

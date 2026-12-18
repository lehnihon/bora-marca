import { orderSchema } from '@bora-marca/contracts';
import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';
import { z } from 'zod';

import { Button } from '../../components/Button';
import { Heading } from '../../components/Heading';
import { Notice } from '../../components/Notice';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { formatAmount } from '../../lib/orders/cart';
import { formatWhen, ORDER_STATUS } from '../../lib/orders/labels';
import { text, theme } from '../../lib/theme';

/** Sem `businessId`, os pedidos de quem compra; com ele, a caixa de pedidos do negócio. */
export function OrdersScreen({ businessId }: { readonly businessId?: string }) {
  const router = useRouter();
  const path = businessId ? `/businesses/${encodeURIComponent(businessId)}/orders` : '/me/orders';
  const { resource, reload } = useResource(path, () => api.request(path, z.array(orderSchema)));
  return (
    <Screen>
      <Heading title={businessId ? 'Pedidos recebidos' : 'Meus pedidos'} />
      <ResourceView resource={resource} loading="Carregando os pedidos…" onRetry={reload}>
        {(orders) =>
          orders.length === 0 ? (
            <Notice tone="info" title="Nenhum pedido ainda" />
          ) : (
            <View style={{ gap: theme.space[4] }}>
              {orders.map((order) => (
                <View key={order.id} style={{ gap: theme.space[1] }}>
                  <Text style={text.label}>
                    Pedido {order.number} ·{' '}
                    {order.role === 'provider' ? order.customerName : order.businessName}
                  </Text>
                  <Text style={text.small}>
                    {ORDER_STATUS[order.status]} · {formatAmount(order.totalMinor)} · retirada{' '}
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
                </View>
              ))}
            </View>
          )
        }
      </ResourceView>
    </Screen>
  );
}

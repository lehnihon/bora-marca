import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';

import { loadMyOrders } from '../../lib/api/orders';
import { getSession } from '../../lib/api/server';
import { routes } from '../../lib/navigation';
import { OrdersScreen } from '../../screens/orders/OrdersScreen';
import { ServiceUnavailableScreen } from '../../screens/ServiceUnavailableScreen';

export const metadata: Metadata = { title: 'Meus pedidos de produtos' };

export default async function Page() {
  const session = await getSession();
  if (session.status === 'anonymous') {
    redirect(`${routes.signIn}?next=${encodeURIComponent(routes.orders)}`);
  }
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  const data = await loadMyOrders();
  if (data.status === 'not_found') notFound();
  if (data.status !== 'ok') return <ServiceUnavailableScreen />;
  return (
    <OrdersScreen
      title="Meus pedidos de produtos"
      items={data.orders}
      empty="Você ainda não registrou nenhum pedido."
    />
  );
}

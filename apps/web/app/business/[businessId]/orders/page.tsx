import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';

import { loadOrderInbox } from '../../../../lib/api/orders';
import { getSession } from '../../../../lib/api/server';
import { routes } from '../../../../lib/navigation';
import { OrdersScreen } from '../../../../screens/orders/OrdersScreen';
import { ServiceUnavailableScreen } from '../../../../screens/ServiceUnavailableScreen';

export const metadata: Metadata = { title: 'Pedidos de produtos' };

export default async function Page({ params }: PageProps<'/business/[businessId]/orders'>) {
  const { businessId } = await params;
  const session = await getSession();
  if (session.status === 'anonymous') {
    redirect(
      `${routes.signIn}?next=${encodeURIComponent(`${routes.business}/${businessId}/orders`)}`,
    );
  }
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  const data = await loadOrderInbox(businessId);
  if (data.status === 'not_found') notFound();
  if (data.status !== 'ok') return <ServiceUnavailableScreen />;
  return (
    <OrdersScreen
      title="Pedidos de produtos"
      items={data.orders}
      empty="Nenhum pedido registrado por enquanto."
    />
  );
}

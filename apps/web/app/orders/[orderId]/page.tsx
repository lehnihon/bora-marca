import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';

import { loadOrder } from '../../../lib/api/orders';
import { getSession } from '../../../lib/api/server';
import { routes } from '../../../lib/navigation';
import { OrderScreen } from '../../../screens/orders/OrderScreen';
import { ServiceUnavailableScreen } from '../../../screens/ServiceUnavailableScreen';

export const metadata: Metadata = { title: 'Pedido de produtos' };

export default async function Page({ params }: PageProps<'/orders/[orderId]'>) {
  const { orderId } = await params;
  const session = await getSession();
  if (session.status === 'anonymous') {
    redirect(`${routes.signIn}?next=${encodeURIComponent(`${routes.orders}/${orderId}`)}`);
  }
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  const data = await loadOrder(orderId);
  if (data.status === 'not_found') notFound();
  if (data.status !== 'ok') return <ServiceUnavailableScreen />;
  return <OrderScreen initial={data.order} />;
}

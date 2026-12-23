import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';

import { loadShop } from '../../../../lib/api/orders';
import { getCustomerSession } from '../../../../lib/api/account';
import { routes } from '../../../../lib/navigation';
import { ShopScreen } from '../../../../screens/orders/ShopScreen';
import { ServiceUnavailableScreen } from '../../../../screens/ServiceUnavailableScreen';

export const metadata: Metadata = { title: 'Fazer pedido' };

export default async function Page({ params }: PageProps<'/profiles/[slug]/order'>) {
  const { slug } = await params;
  const session = await getCustomerSession();
  if (session.status === 'anonymous') {
    redirect(`${routes.signIn}?next=${encodeURIComponent(`/profiles/${slug}/order`)}`);
  }
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  const data = await loadShop(slug);
  if (data.status === 'not_found') notFound();
  if (data.status !== 'ok') return <ServiceUnavailableScreen />;
  return <ShopScreen shop={data.shop} />;
}

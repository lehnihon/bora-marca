import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';

import { loadItems } from '../../../../lib/api/business';
import { getSession } from '../../../../lib/api/server';
import { routes } from '../../../../lib/navigation';
import { ItemsScreen } from '../../../../screens/business/ItemsScreen';
import { ServiceUnavailableScreen } from '../../../../screens/ServiceUnavailableScreen';

export const metadata: Metadata = { title: 'Catálogo' };

export default async function Page({ params }: PageProps<'/business/[businessId]/items'>) {
  const { businessId } = await params;
  const session = await getSession();
  if (session.status === 'anonymous') {
    redirect(`${routes.signIn}?next=${encodeURIComponent(routes.business)}`);
  }
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  const data = await loadItems(businessId);
  if (data.status === 'not_found') notFound();
  if (data.status !== 'ok') return <ServiceUnavailableScreen />;
  return <ItemsScreen businessId={businessId} items={data.items} />;
}

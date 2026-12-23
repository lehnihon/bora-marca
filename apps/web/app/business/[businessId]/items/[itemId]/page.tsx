import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';

import { loadItemForm } from '../../../../../lib/api/business';
import { getSession } from '../../../../../lib/api/server';
import { routes } from '../../../../../lib/navigation';
import { ItemFormScreen } from '../../../../../screens/business/ItemFormScreen';
import { ServiceUnavailableScreen } from '../../../../../screens/ServiceUnavailableScreen';

export const metadata: Metadata = { title: 'Editar item' };

export default async function Page({ params }: PageProps<'/business/[businessId]/items/[itemId]'>) {
  const { businessId, itemId } = await params;
  const session = await getSession();
  if (session.status === 'anonymous') {
    redirect(`${routes.signIn}?next=${encodeURIComponent(routes.business)}`);
  }
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  const data = await loadItemForm(businessId, itemId);
  if (data.status === 'not_found') notFound();
  if (data.status !== 'ok') return <ServiceUnavailableScreen />;
  return <ItemFormScreen businessId={businessId} item={data.item} categories={data.categories} />;
}

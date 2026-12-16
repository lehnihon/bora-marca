import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';

import { loadServiceForm } from '../../../../../lib/api/business';
import { getSession } from '../../../../../lib/api/server';
import { routes } from '../../../../../lib/navigation';
import { ServiceFormScreen } from '../../../../../screens/business/ServiceFormScreen';
import { ServiceUnavailableScreen } from '../../../../../screens/ServiceUnavailableScreen';

export const metadata: Metadata = { title: 'Editar serviço' };

export default async function Page({
  params,
}: PageProps<'/business/[businessId]/services/[serviceId]'>) {
  const { businessId, serviceId } = await params;
  const session = await getSession();
  if (session.status === 'anonymous') {
    redirect(`${routes.signIn}?next=${encodeURIComponent(routes.business)}`);
  }
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  const data = await loadServiceForm(businessId, serviceId);
  if (data.status === 'not_found') notFound();
  if (data.status !== 'ok') return <ServiceUnavailableScreen />;
  return (
    <ServiceFormScreen
      businessId={businessId}
      service={data.service}
      categories={data.categories}
    />
  );
}

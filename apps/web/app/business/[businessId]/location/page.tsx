import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';

import { loadBusinessLocation } from '../../../../lib/api/business';
import { getSession } from '../../../../lib/api/server';
import { routes } from '../../../../lib/navigation';
import { LocationScreen } from '../../../../screens/business/LocationScreen';
import { ServiceUnavailableScreen } from '../../../../screens/ServiceUnavailableScreen';

export const metadata: Metadata = { title: 'Onde você atende' };

export default async function Page({ params }: PageProps<'/business/[businessId]/location'>) {
  const { businessId } = await params;
  const session = await getSession();
  if (session.status === 'anonymous') {
    redirect(`${routes.signIn}?next=${encodeURIComponent(routes.business)}`);
  }
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  const data = await loadBusinessLocation(businessId);
  if (data.status === 'not_found') notFound();
  if (data.status !== 'ok') return <ServiceUnavailableScreen />;
  return (
    <LocationScreen
      businessId={businessId}
      location={data.location}
      neighborhoods={data.neighborhoods}
    />
  );
}

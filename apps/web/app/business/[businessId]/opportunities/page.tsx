import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';

import { loadOpportunities } from '../../../../lib/api/requests';
import { getSession } from '../../../../lib/api/server';
import { routes } from '../../../../lib/navigation';
import { OpportunitiesScreen } from '../../../../screens/requests/OpportunitiesScreen';
import { ServiceUnavailableScreen } from '../../../../screens/ServiceUnavailableScreen';

export const metadata: Metadata = { title: 'Oportunidades' };

export default async function Page({ params }: PageProps<'/business/[businessId]/opportunities'>) {
  const { businessId } = await params;
  const session = await getSession();
  if (session.status === 'anonymous') {
    redirect(
      `${routes.signIn}?next=${encodeURIComponent(`${routes.business}/${businessId}/opportunities`)}`,
    );
  }
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  const data = await loadOpportunities(businessId);
  if (data.status === 'not_found') notFound();
  if (data.status !== 'ok') return <ServiceUnavailableScreen />;
  return <OpportunitiesScreen businessId={businessId} initial={data.requests} />;
}

import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';

import { loadLeadPreferences } from '../../../../lib/api/requests';
import { getSession } from '../../../../lib/api/server';
import { routes } from '../../../../lib/navigation';
import { LeadCategoriesScreen } from '../../../../screens/requests/LeadCategoriesScreen';
import { ServiceUnavailableScreen } from '../../../../screens/ServiceUnavailableScreen';

export const metadata: Metadata = { title: 'Categorias que você recebe' };

export default async function Page({ params }: PageProps<'/business/[businessId]/opportunities'>) {
  const { businessId } = await params;
  const session = await getSession();
  if (session.status === 'anonymous') {
    redirect(
      `${routes.signIn}?next=${encodeURIComponent(`${routes.business}/${businessId}/categories`)}`,
    );
  }
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  const data = await loadLeadPreferences(businessId);
  if (data.status === 'not_found') notFound();
  if (data.status !== 'ok') return <ServiceUnavailableScreen />;
  return <LeadCategoriesScreen businessId={businessId} options={data.options} />;
}

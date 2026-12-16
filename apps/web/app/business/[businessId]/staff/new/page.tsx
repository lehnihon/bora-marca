import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';

import { loadStaffForm } from '../../../../../lib/api/scheduling';
import { StaffFormScreen } from '../../../../../screens/business/StaffFormScreen';
import { getSession } from '../../../../../lib/api/server';
import { routes } from '../../../../../lib/navigation';
import { ServiceUnavailableScreen } from '../../../../../screens/ServiceUnavailableScreen';

export const metadata: Metadata = { title: 'Novo profissional' };

export default async function Page({ params }: PageProps<'/business/[businessId]/staff/new'>) {
  const { businessId } = await params;
  const session = await getSession();
  if (session.status === 'anonymous') {
    redirect(`${routes.signIn}?next=${encodeURIComponent(routes.business)}`);
  }
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  const data = await loadStaffForm(businessId, null);
  if (data.status === 'not_found') notFound();
  if (data.status !== 'ok') return <ServiceUnavailableScreen />;
  return <StaffFormScreen businessId={businessId} member={data.member} services={data.services} />;
}

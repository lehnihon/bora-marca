import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';

import { loadStaff } from '../../../../lib/api/scheduling';
import { StaffScreen } from '../../../../screens/business/StaffScreen';
import { getSession } from '../../../../lib/api/server';
import { routes } from '../../../../lib/navigation';
import { ServiceUnavailableScreen } from '../../../../screens/ServiceUnavailableScreen';

export const metadata: Metadata = { title: 'Equipe' };

export default async function Page({ params }: PageProps<'/business/[businessId]/staff'>) {
  const { businessId } = await params;
  const session = await getSession();
  if (session.status === 'anonymous') {
    redirect(`${routes.signIn}?next=${encodeURIComponent(routes.business)}`);
  }
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  const data = await loadStaff(businessId);
  if (data.status === 'not_found') notFound();
  if (data.status !== 'ok') return <ServiceUnavailableScreen />;
  return <StaffScreen businessId={businessId} staff={data.staff} />;
}

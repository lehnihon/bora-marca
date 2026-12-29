import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';

import { loadHours } from '../../../../lib/api/scheduling';
import { HoursScreen } from '../../../../screens/business/HoursScreen';
import { getSession } from '../../../../lib/api/server';
import { routes } from '../../../../lib/navigation';
import { ServiceUnavailableScreen } from '../../../../screens/ServiceUnavailableScreen';

export const metadata: Metadata = { title: 'Horários' };

export default async function Page({
  params,
  searchParams,
}: PageProps<'/business/[businessId]/hours'>) {
  const { businessId } = await params;
  const session = await getSession();
  if (session.status === 'anonymous') {
    redirect(`${routes.signIn}?next=${encodeURIComponent(routes.business)}`);
  }
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  const { staff } = await searchParams;
  const data = await loadHours(businessId, typeof staff === 'string' ? staff : null);
  if (data.status === 'not_found') notFound();
  if (data.status !== 'ok') return <ServiceUnavailableScreen />;
  return (
    <HoursScreen
      businessId={businessId}
      hours={data.hours}
      staff={data.staff}
      blocks={data.blocks}
      settings={data.settings}
    />
  );
}

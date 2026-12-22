import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';

import { loadAgenda } from '../../../../lib/api/booking';
import { loadOrderInbox } from '../../../../lib/api/orders';
import { loadOpportunities } from '../../../../lib/api/requests';
import { getSession } from '../../../../lib/api/server';
import { routes } from '../../../../lib/navigation';
import { parseAgendaQuery } from '../../../../screens/appointments/agenda-query';
import { TodayScreen } from '../../../../screens/business/TodayScreen';
import { ServiceUnavailableScreen } from '../../../../screens/ServiceUnavailableScreen';

export const metadata: Metadata = { title: 'Hoje' };

export default async function Page({ params }: PageProps<'/business/[businessId]/today'>) {
  const { businessId } = await params;
  const session = await getSession();
  if (session.status === 'anonymous') {
    redirect(`${routes.signIn}?next=${encodeURIComponent(routes.business)}`);
  }
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  const { date } = parseAgendaQuery({});
  const [agenda, requests, orders] = await Promise.all([
    loadAgenda(businessId, { from: date, days: '1' }),
    loadOpportunities(businessId),
    loadOrderInbox(businessId),
  ]);
  if (agenda.status === 'not_found') notFound();
  if (agenda.status !== 'ok') return <ServiceUnavailableScreen />;
  return (
    <TodayScreen
      businessId={businessId}
      date={date}
      agenda={agenda.agenda}
      requests={requests.status === 'ok' ? requests.requests : []}
      orders={orders.status === 'ok' ? orders.orders : []}
    />
  );
}

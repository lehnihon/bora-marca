import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { getCustomerSession } from '../../lib/api/account';
import { routes } from '../../lib/navigation';
import { ServiceUnavailableScreen } from '../../screens/ServiceUnavailableScreen';
import { loadMyOrders } from '../../lib/api/orders';
import { loadAppointments } from '../../lib/api/booking';
import { AppointmentsScreen } from '../../screens/appointments/AppointmentsScreen';

export const metadata: Metadata = { title: 'Agenda' };

export default async function Page({ searchParams }: PageProps<'/appointments'>) {
  const { when } = await searchParams;
  const session = await getCustomerSession();
  if (session.status === 'anonymous') {
    redirect(`${routes.signIn}?next=${encodeURIComponent(routes.appointments)}`);
  }
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  const data = await loadAppointments();
  if (data.status !== 'ok') return <ServiceUnavailableScreen />;
  const orders = await loadMyOrders();
  return (
    <AppointmentsScreen
      items={data.items}
      orders={orders.status === 'ok' ? orders.orders : []}
      past={when === 'past'}
    />
  );
}

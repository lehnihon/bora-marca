import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { getSession } from '../../lib/api/server';
import { routes } from '../../lib/navigation';
import { ServiceUnavailableScreen } from '../../screens/ServiceUnavailableScreen';
import { loadAppointments } from '../../lib/api/booking';
import { AppointmentsScreen } from '../../screens/appointments/AppointmentsScreen';

export const metadata: Metadata = { title: 'Meus horários' };

export default async function Page() {
  const session = await getSession();
  if (session.status === 'anonymous') {
    redirect(`${routes.signIn}?next=${encodeURIComponent(routes.appointments)}`);
  }
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  const data = await loadAppointments();
  if (data.status !== 'ok') return <ServiceUnavailableScreen />;
  return <AppointmentsScreen items={data.items} />;
}

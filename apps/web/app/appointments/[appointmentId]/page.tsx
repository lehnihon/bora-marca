import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';

import { getSession } from '../../../lib/api/server';
import { routes } from '../../../lib/navigation';
import { ServiceUnavailableScreen } from '../../../screens/ServiceUnavailableScreen';
import { loadAppointment } from '../../../lib/api/booking';
import { AppointmentScreen } from '../../../screens/appointments/AppointmentScreen';

export const metadata: Metadata = { title: 'Horário' };

export default async function Page({ params }: PageProps<'/appointments/[appointmentId]'>) {
  const { appointmentId } = await params;
  const session = await getSession();
  if (session.status === 'anonymous') {
    redirect(
      `${routes.signIn}?next=${encodeURIComponent(`${routes.appointments}/${appointmentId}`)}`,
    );
  }
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  const data = await loadAppointment(appointmentId);
  if (data.status === 'not_found') notFound();
  if (data.status !== 'ok') return <ServiceUnavailableScreen />;
  return <AppointmentScreen initial={data.appointment} options={data.options} />;
}

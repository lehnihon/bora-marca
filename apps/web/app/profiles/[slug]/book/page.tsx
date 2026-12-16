import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';

import { getSession } from '../../../../lib/api/server';
import { routes } from '../../../../lib/navigation';
import { ServiceUnavailableScreen } from '../../../../screens/ServiceUnavailableScreen';
import { loadBookingOptions } from '../../../../lib/api/booking';
import { BookingScreen } from '../../../../screens/appointments/BookingScreen';

export const metadata: Metadata = { title: 'Agendar horário', robots: { index: false } };

export default async function Page({ params }: PageProps<'/profiles/[slug]/book'>) {
  const { slug } = await params;
  const session = await getSession();
  if (session.status === 'anonymous') {
    redirect(`${routes.signIn}?next=${encodeURIComponent(`/profiles/${slug}/book`)}`);
  }
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  const data = await loadBookingOptions(slug);
  if (data.status === 'not_found') notFound();
  if (data.status !== 'ok') return <ServiceUnavailableScreen />;
  return <BookingScreen options={data.options} />;
}

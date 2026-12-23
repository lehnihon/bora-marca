import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';

import { getCustomerSession } from '../../../../lib/api/account';
import { routes } from '../../../../lib/navigation';
import { ServiceUnavailableScreen } from '../../../../screens/ServiceUnavailableScreen';
import { loadBookingOptions } from '../../../../lib/api/booking';
import { BookingScreen } from '../../../../screens/appointments/BookingScreen';

export const metadata: Metadata = { title: 'Agendar horário', robots: { index: false } };

export default async function Page({ params, searchParams }: PageProps<'/profiles/[slug]/book'>) {
  const { slug } = await params;
  const { service, date, time } = await searchParams;
  const one = (value: unknown) => (typeof value === 'string' ? value : undefined);
  const session = await getCustomerSession();
  if (session.status === 'anonymous') {
    redirect(`${routes.signIn}?next=${encodeURIComponent(`/profiles/${slug}/book`)}`);
  }
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  const data = await loadBookingOptions(slug);
  if (data.status === 'not_found') notFound();
  if (data.status !== 'ok') return <ServiceUnavailableScreen />;
  const preset = { itemId: one(service), date: one(date), time: one(time) };
  return <BookingScreen options={data.options} preset={preset} />;
}

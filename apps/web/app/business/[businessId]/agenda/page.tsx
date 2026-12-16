import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';

import { getSession } from '../../../../lib/api/server';
import { routes } from '../../../../lib/navigation';
import { ServiceUnavailableScreen } from '../../../../screens/ServiceUnavailableScreen';
import { loadAgenda } from '../../../../lib/api/booking';
import { agendaRange } from '../../../../screens/appointments/agenda-range';
import { AgendaScreen } from '../../../../screens/appointments/AgendaScreen';
import { parseAgendaQuery } from '../../../../screens/appointments/agenda-query';

export const metadata: Metadata = { title: 'Agenda' };

export default async function Page({
  params,
  searchParams,
}: PageProps<'/business/[businessId]/agenda'>) {
  const { businessId } = await params;
  const session = await getSession();
  if (session.status === 'anonymous') {
    redirect(`${routes.signIn}?next=${encodeURIComponent(routes.business)}`);
  }
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  const { view, date, filters } = parseAgendaQuery(await searchParams);
  const range = agendaRange(view, date);
  const data = await loadAgenda(businessId, {
    from: range.from,
    days: String(range.days),
    ...(filters.staffId ? { staffId: filters.staffId } : {}),
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.mine ? { mine: 'true' } : {}),
  });
  if (data.status === 'not_found') notFound();
  if (data.status !== 'ok') return <ServiceUnavailableScreen />;
  return (
    <AgendaScreen
      businessId={businessId}
      agenda={data.agenda}
      view={view}
      date={date}
      previous={range.previous}
      next={range.next}
      filters={filters}
    />
  );
}

import type { Agenda, Appointment } from '@bora-marca/contracts';
import Link from 'next/link';

import { PageHeading } from '../../components/PageHeading';
import { routes } from '../../lib/navigation';
import { AgendaFilters } from './AgendaFilters';
import type { AgendaFilterValues } from './agenda-query';
import type { AgendaView } from './agenda-range';
import { AppointmentList } from './AppointmentList';
import { formatDay } from './labels';
import { OperationalAlertsForm } from './OperationalAlertsForm';

const VIEWS: Record<AgendaView, string> = { day: 'Dia', week: 'Semana', month: 'Mês' };

export interface AgendaScreenProps {
  readonly businessId: string;
  readonly agenda: Agenda;
  readonly view: AgendaView;
  readonly date: string;
  readonly previous: string;
  readonly next: string;
  readonly filters: AgendaFilterValues;
}

function byDay(items: readonly Appointment[]) {
  const days = new Map<string, Appointment[]>();
  for (const item of items) {
    const label = formatDay(item.startsAt, item.timezone);
    days.set(label, [...(days.get(label) ?? []), item]);
  }
  return [...days];
}

export function AgendaScreen(props: AgendaScreenProps) {
  const { businessId, agenda, view, date, filters } = props;
  const href = (next: { view?: AgendaView; date?: string }) => {
    const query = new URLSearchParams({
      view: next.view ?? view,
      date: next.date ?? date,
      ...(filters.staffId ? { staffId: filters.staffId } : {}),
      ...(filters.serviceId ? { serviceId: filters.serviceId } : {}),
      ...(filters.locationId ? { locationId: filters.locationId } : {}),
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.mine ? { mine: 'true' } : {}),
    }).toString();
    return `${routes.business}/${businessId}/agenda?${query}`;
  };
  const link = 'inline-flex min-h-11 items-center font-semibold text-brand-primary underline';

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <PageHeading title={`Agenda de ${agenda.businessName}`} />
      <nav aria-label="Período" className="flex flex-wrap gap-4">
        {Object.entries(VIEWS).map(([key, label]) => (
          <Link
            key={key}
            href={href({ view: key as AgendaView })}
            aria-current={key === view ? 'page' : undefined}
            className={key === view ? 'inline-flex min-h-11 items-center font-bold text-ink' : link}
          >
            {label}
          </Link>
        ))}
        <Link href={href({ date: props.previous })} className={link}>
          Anterior
        </Link>
        <Link href={href({ date: props.next })} className={link}>
          Próximo
        </Link>
      </nav>
      <AgendaFilters
        key={`${view}${date}`}
        base={`${routes.business}/${businessId}/agenda`}
        view={view}
        date={date}
        staff={agenda.staff}
        services={agenda.services}
        locations={agenda.locations}
        canSeeAll={agenda.canSeeAll}
        filters={filters}
      />
      {agenda.appointments.length === 0 ? (
        <p className="text-ink-secondary">Nenhum horário neste período.</p>
      ) : (
        byDay(agenda.appointments).map(([day, items]) => (
          <section key={day} className="flex flex-col gap-2">
            <h2 className="font-brand text-lg font-semibold text-ink">{day}</h2>
            <AppointmentList items={items} timeOnly />
          </section>
        ))
      )}
      {agenda.operationalAlerts === null ? null : (
        <OperationalAlertsForm businessId={businessId} enabled={agenda.operationalAlerts} />
      )}
      <Link href={`${routes.business}/${businessId}/hours`} className={link}>
        Horários e bloqueios
      </Link>
    </div>
  );
}

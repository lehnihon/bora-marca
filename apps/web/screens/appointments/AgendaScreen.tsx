import type { Agenda, Appointment } from '@bora-marca/contracts';
import Link from 'next/link';

import { PageHeading } from '../../components/PageHeading';
import { segmentedTrack } from '../../components/segmented-class';
import { cn } from '../../lib/cn';
import { routes } from '../../lib/navigation';
import { AgendaFilters } from './AgendaFilters';
import { type AgendaFilterValues, parseAgendaQuery } from './agenda-query';
import { agendaRange, type AgendaView } from './agenda-range';
import { AppointmentList } from './AppointmentList';
import { formatDay } from './labels';

const VIEWS: Record<AgendaView, string> = { day: 'Dia', week: 'Semana', month: 'Mês' };

interface AgendaScreenProps {
  readonly businessId: string;
  readonly agenda: Agenda;
  readonly view: AgendaView;
  readonly date: string;
  readonly previous: string;
  readonly next: string;
  readonly filters: AgendaFilterValues;
}

const monthOf = new Intl.DateTimeFormat('pt-BR', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});
const short = (date: string) => date.split('-').reverse().slice(0, 2).join('/');

/** O que está à vista: o dia, o intervalo da semana ou o mês. */
function rangeLabel(view: AgendaView, date: string) {
  const { from, days } = agendaRange(view, date);
  if (view === 'month') return monthOf.format(new Date(`${from}T12:00:00Z`));
  if (view === 'day') return from.split('-').reverse().join('/');
  const end = new Date(`${from}T12:00:00Z`);
  end.setUTCDate(end.getUTCDate() + days - 1);
  return `${short(from)} a ${short(end.toISOString().slice(0, 10))}`;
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
  const { date: today } = parseAgendaQuery({});
  const href = (next: { view?: AgendaView; date?: string }) => {
    const query = new URLSearchParams({
      view: next.view ?? view,
      date: next.date ?? date,
      ...(filters.staffId ? { staffId: filters.staffId } : {}),
      ...(filters.itemId ? { itemId: filters.itemId } : {}),
      ...(filters.locationId ? { locationId: filters.locationId } : {}),
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.mine ? { mine: 'true' } : {}),
    }).toString();
    return `${routes.business}/${businessId}/agenda?${query}`;
  };
  const link = 'inline-flex min-h-11 items-center font-semibold text-brand-primary';
  const arrow =
    'flex size-11 items-center justify-center rounded-full border border-border-subtle bg-raised text-xl text-brand-primary no-underline hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';
  const active = [
    filters.staffId,
    filters.itemId,
    filters.locationId,
    filters.status,
    filters.mine,
  ].filter(Boolean).length;

  return (
    <div className="flex flex-col gap-6">
      <PageHeading title="Agenda" lead={agenda.businessName} bell />
      <div className="flex flex-col gap-3">
        <nav aria-label="Período" className={segmentedTrack}>
          {Object.entries(VIEWS).map(([key, label]) => (
            <Link
              key={key}
              href={href({ view: key as AgendaView })}
              aria-current={key === view ? 'page' : undefined}
              className={cn(
                'flex min-h-11 flex-1 items-center justify-center rounded-sm text-sm font-semibold no-underline',
                key === view ? 'bg-raised text-ink' : 'text-ink-secondary',
              )}
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link href={href({ date: props.previous })} aria-label="Anterior" className={arrow}>
            ‹
          </Link>
          <p className="flex-1 text-center font-brand text-lg font-semibold text-ink">
            {rangeLabel(view, date)}
          </p>
          <Link href={href({ date: props.next })} aria-label="Próximo" className={arrow}>
            ›
          </Link>
        </div>
        <div className="flex flex-wrap justify-between gap-x-4">
          <Link href={href({ date: today })} className={link}>
            Hoje
          </Link>
          <Link href={`${routes.business}/${businessId}/hours`} className={link}>
            Horários e folgas
          </Link>
        </div>
        <details className="rounded-lg border border-border-subtle bg-raised px-4">
          <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-brand-primary">
            {active > 0 ? `Filtros (${String(active)})` : 'Filtros'}
          </summary>
          <div className="pb-4">
            <AgendaFilters
              key={`${view}${date}`}
              base={`${routes.business}/${businessId}/agenda`}
              view={view}
              date={date}
              staff={agenda.staff}
              items={agenda.items}
              locations={agenda.locations}
              canSeeAll={agenda.canSeeAll}
              filters={filters}
            />
          </div>
        </details>
      </div>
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
    </div>
  );
}

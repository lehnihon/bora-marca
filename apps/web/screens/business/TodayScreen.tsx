import type {
  Agenda,
  BookingSettings,
  ManagedBusinessSummary,
  Order,
  ServiceRequest,
} from '@bora-marca/contracts';
import Link from 'next/link';

import { AlertBell } from '../../components/AlertBell';
import { BusinessMark } from '../../components/BusinessMark';
import { ButtonLink } from '../../components/ButtonLink';
import { LogoReverse } from '../../components/LogoReverse';
import { PageHeading } from '../../components/PageHeading';
import { RecentAlerts } from '../../components/RecentAlerts';
import { BookingReadiness } from './BookingReadiness';
import { BusinessSwitcher } from './BusinessSwitcher';
import { RecentProposals } from './RecentProposals';
import { routes } from '../../lib/navigation';
import { STATUS_LABEL, todaySummary } from './today';

const time = (iso: string, timeZone: string) =>
  new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone }).format(
    new Date(iso),
  );
const long = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});

/** Resumo do dia: próximo atendimento, o que espera resposta e o restante da agenda. */
export function TodayScreen({
  businessId,
  businesses = [],
  date,
  agenda,
  requests,
  orders,
  missing = [],
  now = new Date(),
}: {
  readonly businessId: string;
  readonly businesses?: readonly ManagedBusinessSummary[];
  readonly date: string;
  readonly agenda: Agenda;
  readonly requests: readonly ServiceRequest[];
  readonly orders: readonly Order[];
  readonly missing?: BookingSettings['missing'];
  readonly now?: Date;
}) {
  const base = `${routes.business}/${businessId}`;
  const { total, next, later, toConfirm } = todaySummary(agenda, orders, now);
  const counts = [
    ['Horários hoje', total, `${base}/agenda?view=day`],
    ['Para responder', requests.length, `${base}/opportunities`],
    ['Pedidos a confirmar', toConfirm, `${base}/orders`],
  ] as const;
  return (
    <div className="flex flex-col gap-6">
      {/* Mesmo topo de marca do Início, só no celular. */}
      <div className="-mx-4 -mt-6 flex flex-col gap-4 rounded-b-2xl bg-brand-primary p-5 sm:-mx-6 md:hidden">
        <div className="flex items-center justify-between gap-3">
          <LogoReverse />
          <AlertBell inverse />
        </div>
        <div className="flex min-w-0 items-center gap-3">
          <BusinessMark name={agenda.businessName} url={null} />
          <BusinessSwitcher
            businesses={businesses}
            businessId={businessId}
            name={agenda.businessName}
            inverse
          />
        </div>
      </div>
      <PageHeading title="Hoje" lead={long.format(new Date(`${date}T12:00:00Z`))} />
      <BookingReadiness businessId={businessId} missing={missing} />
      <RecentAlerts />
      <RecentProposals businessId={businessId} requests={requests} />
      {next ? (
        <div className="flex flex-col gap-2 rounded-lg bg-brand-primary p-5 text-inverse">
          <p className="text-sm">Próximo atendimento</p>
          <p className="font-brand text-3xl font-semibold">
            {time(next.startsAt, agenda.timezone)}
          </p>
          <p className="break-words">
            {next.customerName ? `${next.customerName} · ` : ''}
            {next.itemName} · {STATUS_LABEL[next.status]}
          </p>
          <div>
            <ButtonLink href={`${routes.appointments}/${next.id}`} variant="secondary">
              Abrir atendimento
            </ButtonLink>
          </div>
        </div>
      ) : (
        <p>{total === 0 ? 'Nenhum horário marcado para hoje.' : 'Os horários de hoje acabaram.'}</p>
      )}
      <ul aria-label="Resumo" className="grid grid-cols-3 gap-2">
        {counts.map(([label, value, href]) => (
          <li key={label}>
            <Link
              href={href}
              className="flex h-full flex-col items-center rounded-lg border border-border-subtle bg-raised p-3 text-center no-underline hover:bg-subtle"
            >
              <strong className="font-brand text-lg text-ink">{value}</strong>
              <span className="text-sm text-ink-secondary">{label}</span>
            </Link>
          </li>
        ))}
      </ul>
      {later.length > 0 ? (
        <section aria-label="Depois" className="flex flex-col gap-2">
          <h2 className="font-brand text-lg font-semibold text-ink">Depois</h2>
          <ul className="divide-y divide-border-subtle border-y border-border-subtle">
            {later.map((item) => (
              <li key={item.id}>
                <Link
                  href={`${routes.appointments}/${item.id}`}
                  className="flex min-h-12 items-center gap-4 py-2 text-ink no-underline hover:bg-subtle"
                >
                  <strong className="font-brand">{time(item.startsAt, agenda.timezone)}</strong>
                  <span className="min-w-0 break-words">
                    {item.customerName ? `${item.customerName} · ` : ''}
                    {item.itemName} · {STATUS_LABEL[item.status]}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

import type {
  AvailabilityException,
  BookingSettings,
  ManagedStaff,
  WeeklyHours,
} from '@bora-marca/contracts';
import Link from 'next/link';

import { PageHeading } from '../../components/PageHeading';
import { cn } from '../../lib/cn';
import { routes } from '../../lib/navigation';
import { BackLink } from './BackLink';
import { Blocks } from './Blocks';
import { BookingReadiness } from './BookingReadiness';
import { NoticeForm } from './NoticeForm';
import { WeekHoursForm } from './WeekHoursForm';

export function HoursScreen({
  businessId,
  hours,
  staff,
  blocks,
  settings,
}: {
  readonly businessId: string;
  readonly hours: WeeklyHours;
  readonly staff: readonly ManagedStaff[];
  readonly blocks: readonly AvailabilityException[];
  readonly settings: BookingSettings;
}) {
  const base = `${routes.business}/${businessId}`;
  const choices = [
    { id: null, label: 'Padrão do negócio', href: `${base}/hours` },
    ...staff.map((member) => ({
      id: member.id,
      label: member.displayName,
      href: `${base}/hours?staff=${member.id}`,
    })),
  ];
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <BackLink href={base}>Voltar ao negócio</BackLink>
      <PageHeading
        title="Horários"
        info="Quem não tem horário próprio segue o padrão do negócio."
      />
      <BookingReadiness businessId={businessId} missing={settings.missing} />
      {staff.length > 0 ? (
        <nav aria-label="Horário de quem">
          <ul className="flex flex-wrap gap-x-4">
            {choices.map((choice) => (
              <li key={choice.href}>
                <Link
                  href={choice.href}
                  aria-current={choice.id === hours.staffId ? 'true' : undefined}
                  className={cn(
                    'inline-flex min-h-11 items-center font-semibold text-brand-primary',
                    choice.id === hours.staffId && 'text-ink no-underline',
                  )}
                >
                  {choice.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
      <h2 id="week-title" className="font-brand text-xl font-semibold text-ink">
        Semana
      </h2>
      <WeekHoursForm key={hours.staffId ?? 'business'} businessId={businessId} hours={hours} />
      <NoticeForm businessId={businessId} initial={settings.minNoticeMinutes} />
      <Blocks businessId={businessId} staff={staff} blocks={blocks} />
    </div>
  );
}

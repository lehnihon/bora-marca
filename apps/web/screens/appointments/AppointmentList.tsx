import type { Appointment } from '@bora-marca/contracts';

import { type AgendaRow, AgendaRows } from '../../components/AgendaRows';
import { routes } from '../../lib/navigation';
import { appointmentTone } from '../../lib/status-tones';
import { formatTime, formatWhen, statusText } from './labels';

export function appointmentRow(item: Appointment, timeOnly = false): AgendaRow {
  const who = item.role === 'provider' ? item.customerName : item.businessName;
  return {
    id: item.id,
    href: `${routes.appointments}/${item.id}`,
    at: item.startsAt,
    timeZone: item.timezone,
    showDay: !timeOnly,
    title: timeOnly
      ? `${formatTime(item.startsAt, item.timezone)}–${formatTime(item.endsAt, item.timezone)}`
      : formatWhen(item.startsAt, item.timezone),
    detail: `${item.itemName} · ${who ?? ''}${item.staffName ? ` · ${item.staffName}` : ''}`,
    status: statusText(item),
    tone: item.awaitingUpdate ? 'warning' : appointmentTone(item.status),
  };
}

export function AppointmentList({
  items,
  timeOnly = false,
}: {
  readonly items: readonly Appointment[];
  readonly timeOnly?: boolean;
}) {
  return <AgendaRows rows={items.map((item) => appointmentRow(item, timeOnly))} />;
}

'use client';

import { availableDaysSchema } from '@bora-marca/contracts';

import { CalendarField } from '../../../components/form';
import { api } from '../../../lib/api/client';

/** Calendário com os dias que têm horário para o que foi escolhido. */
export function DayStep({
  base,
  query,
  today,
  onPicked,
}: {
  readonly base: string;
  readonly query: string;
  readonly today: string;
  readonly onPicked: () => void;
}) {
  return (
    <CalendarField
      name="date"
      label="Dia"
      today={today}
      loadKey={query}
      loadDays={(from, to) =>
        api.request(`${base}/days?${query}&from=${from}&to=${to}`, availableDaysSchema)
      }
      onPicked={onPicked}
    />
  );
}
